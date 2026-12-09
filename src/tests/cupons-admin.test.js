import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import express from 'express';
import { Marketplace } from '../services/Marketplace.js';
import { criarRotasCupons } from '../routes/cupons.js';
import { criarControladorCupons } from '../controllers/cupons.js';
import { criarApp } from '../app.js';

// Para simular o login (JWT, issue #18) usamos o header X-Papel.
// Quando o JWT existir, esse middleware sai e req.usuario vem do token.
function criarServidorDeTeste(marketplace) {
  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const papel = req.headers['x-papel'];
    if (papel) req.usuario = { id: 1, papel };
    next();
  });
  app.use('/api/cupons', criarRotasCupons(criarControladorCupons(marketplace)));
  return createServer(app);
}

let servidor;
let base;

before(async () => {
  const marketplace = new Marketplace({ carregarDadosIniciais: true });
  servidor = criarServidorDeTeste(marketplace);
  await new Promise((ok) => servidor.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${servidor.address().port}/api/cupons`;
});

after(() => new Promise((ok) => servidor.close(ok)));

const chamar = (metodo, caminho, { papel, corpo } = {}) =>
  fetch(`${base}${caminho}`, {
    method: metodo,
    headers: {
      ...(papel ? { 'X-Papel': papel } : {}),
      ...(corpo ? { 'Content-Type': 'application/json' } : {}),
    },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });

const cupomValido = {
  codigo: 'TESTEADMIN10',
  tipo: 'percentual',
  valor: 10,
  validade: '2099-12-31',
};

test('sem login: 401 em todas as rotas de cupom', async () => {
  assert.equal((await chamar('GET', '')).status, 401);
  assert.equal((await chamar('POST', '', { corpo: cupomValido })).status, 401);
  assert.equal((await chamar('DELETE', '/1')).status, 401);
});

test('cliente logado recebe 403 em todas as rotas de cupom', async () => {
  assert.equal((await chamar('GET', '', { papel: 'cliente' })).status, 403);
  assert.equal((await chamar('POST', '', { papel: 'cliente', corpo: cupomValido })).status, 403);
  assert.equal((await chamar('DELETE', '/1', { papel: 'cliente' })).status, 403);
});

test('admin lista os cupons do seed', async () => {
  const resposta = await chamar('GET', '', { papel: 'admin' });
  assert.equal(resposta.status, 200);
  const corpo = await resposta.json();
  assert.equal(corpo.ok, true);
  assert.ok(corpo.dados.length >= 3);
});

test('admin cria cupom válido: 201', async () => {
  const resposta = await chamar('POST', '', { papel: 'admin', corpo: cupomValido });
  assert.equal(resposta.status, 201);
  const corpo = await resposta.json();
  assert.equal(corpo.dados.codigo, 'TESTEADMIN10');
});

test('validade no passado é recusada: 400', async () => {
  const resposta = await chamar('POST', '', {
    papel: 'admin',
    corpo: { ...cupomValido, codigo: 'VENCIDO10', validade: '2020-01-01' },
  });
  assert.equal(resposta.status, 400);
  const corpo = await resposta.json();
  assert.ok(corpo.erros.some((e) => e.includes('futura')));
});

test('tipo fora da lista é recusado: 400', async () => {
  const resposta = await chamar('POST', '', {
    papel: 'admin',
    corpo: { ...cupomValido, codigo: 'TIPOERRADO', tipo: 'brinde' },
  });
  assert.equal(resposta.status, 400);
});

test('código repetido é recusado: 400', async () => {
  const resposta = await chamar('POST', '', { papel: 'admin', corpo: cupomValido });
  assert.equal(resposta.status, 400);
});

test('id inválido na busca: 400; id inexistente: 404', async () => {
  assert.equal((await chamar('GET', '/abc', { papel: 'admin' })).status, 400);
  assert.equal((await chamar('GET', '/9999', { papel: 'admin' })).status, 404);
});

test('admin exclui cupom e ele some da listagem', async () => {
  const criado = await (await chamar('POST', '', {
    papel: 'admin',
    corpo: { ...cupomValido, codigo: 'APAGAR10' },
  })).json();
  const id = criado.dados.id;

  const removido = await chamar('DELETE', `/${id}`, { papel: 'admin' });
  assert.equal(removido.status, 200);

  assert.equal((await chamar('GET', `/${id}`, { papel: 'admin' })).status, 404);
});

test('método não previsto (PUT) responde 405', async () => {
  assert.equal((await chamar('PUT', '/1', { papel: 'admin', corpo: { valor: 5 } })).status, 405);
});
