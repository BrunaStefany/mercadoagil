import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

import { criarServidor } from '../index.js';

test('Middlewares da API', async (t) => {
  const servidor = criarServidor();

  servidor.listen(0, '127.0.0.1');
  await once(servidor, 'listening');

  t.after(() => new Promise((resolve) => servidor.close(resolve)));

  const url = `http://127.0.0.1:${servidor.address().port}`;

  await t.test('Rejeita parâmetros inválidos', async () => {
    const resposta = await fetch(`${url}/api/produtos/abc`);
    const dados = await resposta.json();

    assert.equal(resposta.status, 400);
    assert.equal(dados.ok, false);
    assert.ok(dados.erros.length > 0);
  });

  await t.test('Rejeita corpo com estrutura inválida', async () => {
    const resposta = await fetch(`${url}/api/clientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '[]',
    });

    assert.equal(resposta.status, 400);
    assert.ok((await resposta.json()).erros.length > 0);
  });

  await t.test('Rejeita JSON malformado', async (contexto) => {
    const log = contexto.mock.method(console, 'info', () => {});

    const resposta = await fetch(`${url}/api/clientes`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{',
    });

    assert.equal(resposta.status, 400);
    assert.ok((await resposta.json()).erros.length > 0);

    assert.ok(log.mock.calls.some(({ arguments: args }) =>
      args[0] === 'POST /api/clientes - 400'
    ));
  });

  await t.test('Retorna 404 para rota inexistente', async () => {
    const resposta = await fetch(`${url}/api/inexistente`);

    assert.equal(resposta.status, 404);
    assert.ok((await resposta.json()).erros.length > 0);
  });

  await t.test('Registra logs sem expor dados sensíveis', async (contexto) => {
    const log = contexto.mock.method(console, 'info', () => {});

    const resposta = await fetch(
      `${url}/api/produtos/1?token=valor-sigiloso`
    );

    await resposta.json();

    assert.equal(resposta.status, 200);

    assert.ok(log.mock.calls.some(({ arguments: args }) =>
      args[0] === 'GET /api/produtos/1 - 200'
    ));

    assert.ok(log.mock.calls.every(({ arguments: args }) =>
      !args.join(' ').includes('valor-sigiloso')
    ));
  });

  await t.test('Rejeita charset não suportado', async () => {
    const resposta = await fetch(`${url}/api/clientes`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json; charset=iso-8859-1',
      },
      body: '{}',
    });

    const dados = await resposta.json();

    assert.equal(resposta.status, 415);
    assert.equal(dados.ok, false);
    assert.ok(dados.erros.length > 0);
  });

  await t.test('Trata erros internos sem derrubar a API', async (contexto) => {
    const log = contexto.mock.method(console, 'info', () => {});

    const servidorTeste = criarServidor({
      listarProdutos() {
        throw new Error('Falha interna simulada');
      },
    });

    servidorTeste.listen(0, '127.0.0.1');
    await once(servidorTeste, 'listening');

    contexto.after(() =>
      new Promise((resolve) => servidorTeste.close(resolve))
    );

    const endereco = `http://127.0.0.1:${servidorTeste.address().port}`;

    const resposta = await fetch(`${endereco}/api/produtos`);
    const dados = await resposta.json();

    assert.equal(resposta.status, 500);
    assert.deepEqual(dados, {
      ok: false,
      erros: ['Erro interno do servidor.'],
    });

    assert.ok(log.mock.calls.some(({ arguments: args }) =>
      args[0] === 'GET /api/produtos - 500'
    ));

    const verificacao = await fetch(endereco);

    assert.equal(verificacao.status, 200);
    await verificacao.json();
  });

  await t.test('Servidor continua funcionando após erros', async () => {
    const resposta = await fetch(url);

    assert.equal(resposta.status, 200);
    assert.equal((await resposta.json()).nome, 'MercadoÁgil 2.0');
  });
});