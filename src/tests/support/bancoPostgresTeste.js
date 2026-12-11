// Apoio para testes de banco: sobe um PostgreSQL em memória (PGlite),
// aplica as migrations e os seeders REAIS do projeto e devolve os models.
//
// Não precisa de PostgreSQL instalado nem da pasta pgdata: tudo some ao final.
// Este arquivo não tem testes; ele só exporta funções.
import { randomUUID } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const require = createRequire(import.meta.url);
const RAIZ = resolve(import.meta.dirname, '..', '..', '..');

// Lê os arquivos .cjs de uma pasta, na ordem do nome (mesma ordem do sequelize-cli).
const carregarEmOrdem = (pasta) =>
  readdirSync(join(RAIZ, pasta))
    .filter((arquivo) => arquivo.endsWith('.cjs'))
    .sort()
    .map((arquivo) => ({ nome: arquivo, modulo: require(join(RAIZ, pasta, arquivo)) }));

/**
 * Sobe o banco, roda migrations e (opcionalmente) seeders.
 * Devolve os models do projeto e uma função para desligar tudo.
 */
export async function subirBancoDeTeste({
  seeders = true,
  porta = 55432 + Math.floor(Math.random() * 1000),
} = {}) {
  const pglite = await PGlite.create();
  const servidor = new PGLiteSocketServer({
    db: pglite,
    port: porta,
    host: '127.0.0.1',
  });

  let models;

  const desligar = async () => {
    try {
      await models?.sequelize.close();
    } finally {
      try {
        await servidor.stop();
      } finally {
        await pglite.close();
      }
    }
  };

  try {
    await servidor.start();

    process.env.DATABASE_URL = `postgres://postgres:postgres@127.0.0.1:${porta}/postgres`;
    process.env.NODE_ENV = 'test';
    process.env.DB_SSL = 'false';
    process.env.SEED_PASSWORD ||= randomUUID();

    models = await import('../../models/index.js');

    const { Sequelize } = await import('sequelize');
    const queryInterface = models.sequelize.getQueryInterface();

    const migrations = carregarEmOrdem('migrations');

    for (const { modulo } of migrations) {
      await modulo.up(queryInterface, Sequelize);
    }

    if (seeders) {
      for (const { modulo } of carregarEmOrdem('seeders')) {
        await modulo.up(queryInterface, Sequelize);
      }
    }

    const desfazerMigrations = async () => {
      for (const { modulo } of [...migrations].reverse()) {
        await modulo.down(queryInterface, Sequelize);
      }
    };

    return { ...models, queryInterface, desfazerMigrations, desligar };
  } catch (erro) {
    try {
      await desligar();
    } catch {
      // Preserva o erro original da inicialização.
    }

    throw erro;
  }
}