// Cupons do admin (issue #16): POST, GET e DELETE com Sequelize.
// Roda contra o PostgreSQL em memória (PGlite) com as migrations e seeders reais.
//
// Seeds usados: BEMVINDO10 (percentual), PDA15 (fixo), FRETEZERO (frete).
// O login (JWT, issue #18) ainda não existe: aqui simulamos req.usuario
// com o header X-Papel, só neste arquivo de teste.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import express from 'express';
import { subirBancoDeTeste } from './support/bancoPostgresTeste.js';

let banco;
let servidorAdmin;
let baseAdmin;
let servidorReal;
let baseReal;

before(async () => {
  banco = await subirBancoDeTeste();

  // Só depois de subir o banco: o repositório lê a configuração do banco ao carregar.
  const { criarRotasCupons } = await import('../routes/cupons.js');

  const app = express();
  app.use(express.json());
  app.use((req, res, next) => {
    const papel = req.headers['x-papel'];
    if (papel) req.usuario = { id: 1, papel };
    next();
  });
  app.use('/api/cupons', criarRotasCupons());

  servidorAdmin = createServer(app).listen(0, '127.0.0.1');
  await once(servidorAdmin, 'listening');
  baseAdmin = `http://127.0.0.1:${servidorAdmin.address().port}/api/cupons`;

  // App completo (como em produção): sem login, /api/cupons deve responder 401.
  const { criarApp } = await import('../app.js');
  servidorReal = criarApp().listen(0, '127.0.0.1');
  await once(servidorReal, 'listening');
  baseReal = `http://127.0.0.1:${servidorReal.address().port}/api/cupons`;
});

after(async () => {
  await new Promise((ok) => servidorAdmin?.close(ok));
  await new Promise((ok) => servidorReal?.close(ok));
  await banco?.desligar();
});

const chamar = (metodo, caminho, { papel, corpo, base = baseAdmin } = {}) =>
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

describe('acesso', () => {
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

  test('app completo responde 401 em /api/cupons sem login', async () => {
    assert.equal((await chamar('GET', '', { base: baseReal })).status, 401);
  });

  test('PUT responde 405 para admin (fora desta entrega)', async () => {
    const resposta = await chamar('PUT', '/1', { papel: 'admin', corpo: { valor: 5 } });
    assert.equal(resposta.status, 405);
  });
});

describe('listagem e busca', () => {
  test('admin lista os cupons do seed, em ordem de id', async () => {
    const resposta = await chamar('GET', '', { papel: 'admin' });
    assert.equal(resposta.status, 200);
    const corpo = await resposta.json();
    assert.equal(corpo.ok, true);
    assert.deepEqual(
      corpo.dados.slice(0, 3).map((c) => c.codigo),
      ['BEMVINDO10', 'PDA15', 'FRETEZERO'],
    );
  });

  test('busca por trecho do código, sem diferenciar maiúsculas', async () => {
    const corpo = await (await chamar('GET', '?busca=pda', { papel: 'admin' })).json();
    assert.deepEqual(corpo.dados.map((c) => c.codigo), ['PDA15']);
  });

  test('busca trata % como texto, não como curinga', async () => {
    const corpo = await (await chamar('GET', '?busca=%25', { papel: 'admin' })).json();
    assert.deepEqual(corpo.dados, []);
  });

  test('id inválido na busca: 400; id inexistente: 404', async () => {
    assert.equal((await chamar('GET', '/abc', { papel: 'admin' })).status, 400);
    assert.equal((await chamar('GET', '/9999', { papel: 'admin' })).status, 404);
  });
});

describe('cadastro', () => {
  test('admin cria cupom válido: 201 e grava no banco', async () => {
    const resposta = await chamar('POST', '', { papel: 'admin', corpo: cupomValido });
    assert.equal(resposta.status, 201);

    const corpo = await resposta.json();
    assert.equal(corpo.dados.codigo, 'TESTEADMIN10');
    assert.equal(corpo.dados.valor, 10);
    assert.equal(corpo.dados.valorMinimo, 0);
    assert.equal(corpo.dados.cumulativo, true);

    const gravado = await banco.CupomModel.findOne({ where: { codigo: 'TESTEADMIN10' } });
    assert.ok(gravado, 'cupom deve existir no banco');
    assert.equal(gravado.tipo, 'percentual');
  });

  test('código é salvo em maiúsculas', async () => {
    const resposta = await chamar('POST', '', {
      papel: 'admin',
      corpo: { ...cupomValido, codigo: 'minusc10' },
    });
    assert.equal(resposta.status, 201);
    assert.equal((await resposta.json()).dados.codigo, 'MINUSC10');
  });

  test('validade no passado é recusada: 400', async () => {
    const resposta = await chamar('POST', '', {
      papel: 'admin',
      corpo: { ...cupomValido, codigo: 'VENCIDO10', validade: '2020-01-01' },
    });
    assert.equal(resposta.status, 400);
    const corpo = await resposta.json();
    assert.ok(corpo.erros.some((e) => e.includes('futura')));
    assert.equal(await banco.CupomModel.count({ where: { codigo: 'VENCIDO10' } }), 0);
  });

  test('tipo fora da lista é recusado: 400', async () => {
    const resposta = await chamar('POST', '', {
      papel: 'admin',
      corpo: { ...cupomValido, codigo: 'TIPOERRADO', tipo: 'brinde' },
    });
    assert.equal(resposta.status, 400);
  });

  test('código repetido é recusado: 409', async () => {
    const resposta = await chamar('POST', '', { papel: 'admin', corpo: cupomValido });
    assert.equal(resposta.status, 409);
  });

  test('valor acima do limite do banco é recusado: 400, sem erro 500', async () => {
    const resposta = await chamar('POST', '', {
      papel: 'admin',
      corpo: { ...cupomValido, codigo: 'GRANDE', tipo: 'fixo', valor: 10_000_000_000 },
    });
    assert.equal(resposta.status, 400);
  });
});

describe('exclusão', () => {
  test('admin exclui cupom e ele some da listagem', async () => {
    const criado = await (await chamar('POST', '', {
      papel: 'admin',
      corpo: { ...cupomValido, codigo: 'APAGAR10' },
    })).json();
    const id = criado.dados.id;

    assert.equal((await chamar('DELETE', `/${id}`, { papel: 'admin' })).status, 200);
    assert.equal((await chamar('GET', `/${id}`, { papel: 'admin' })).status, 404);
    assert.equal((await chamar('DELETE', `/${id}`, { papel: 'admin' })).status, 404);
  });

  test('cupom já usado em pedido não pode ser excluído: 409', async () => {
    const cupom = await banco.CupomModel.findOne({ where: { codigo: 'BEMVINDO10' } });
    const pedido = await banco.PedidoModel.create({ cliente_id: 1, status: 'confirmado' });
    await banco.PedidoCupomModel.create({
      pedido_id: pedido.id,
      cupom_id: cupom.id,
      valor_desconto_aplicado: 5,
    });

    const resposta = await chamar('DELETE', `/${cupom.id}`, { papel: 'admin' });
    assert.equal(resposta.status, 409);
    assert.ok(await banco.CupomModel.findByPk(cupom.id), 'cupom usado deve continuar no banco');
  });
});
