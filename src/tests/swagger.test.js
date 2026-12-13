
import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { once } from 'node:events';

import { criarApp } from '../app.js';
import { documentoSwagger } from '../swagger/index.js';

let servidor;
let base;

before(async () => {
  servidor = criarApp().listen(0, '127.0.0.1');
  await once(servidor, 'listening');

  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(async () => {
  if (servidor) {
    await new Promise(resolve => servidor.close(resolve));
  }
});

test('Disponibiliza a interface Swagger em /docs', async () => {
  const resposta = await fetch(`${base}/docs`);
  const html = await resposta.text();

  assert.equal(resposta.status, 200);
  assert.match(resposta.headers.get('content-type'), /text\/html/);
  assert.match(html, /MercadoÁgil 2\.0/);
  assert.match(html, /swagger-ui/);
});

test('Carrega os arquivos da interface Swagger', async () => {
  const arquivos = [
    'swagger-ui.css',
    'swagger-ui-bundle.js',
    'swagger-ui-standalone-preset.js',
    'swagger-ui-init.js',
  ];

  for (const arquivo of arquivos) {
    const resposta = await fetch(`${base}/docs/${arquivo}`);

    assert.equal(resposta.status, 200, arquivo);
    assert.ok((await resposta.text()).length > 0);
  }
});

test('Gera a documentação OpenAPI com suporte a JWT', () => {
  assert.equal(documentoSwagger.openapi, '3.0.3');
  assert.ok(documentoSwagger.paths['/'].get);

  const seguranca = documentoSwagger.components.securitySchemes.bearerAuth;

  assert.equal(seguranca.type, 'http');
  assert.equal(seguranca.scheme, 'bearer');
  assert.equal(seguranca.bearerFormat, 'JWT');
});

test('Documenta o corpo de erro padrão em pedidos e cupons', () => {
  for (const nome of ['Erro', 'ErroCupom']) {
    const schema = documentoSwagger.components.schemas[nome];
    assert.deepEqual(schema.required, ['erros']);
    assert.equal(schema.additionalProperties, false);
    assert.deepEqual(schema.properties, { erros: { type: 'array', items: { type: 'string' } } });
  }

  const confirmacao = documentoSwagger.paths['/api/pedidos/{id}/confirmar'].post;
  assert.deepEqual(Object.keys(confirmacao.responses[409].content['application/json'].example), ['erros']);
});

test('Mantém a API funcionando após integrar o Swagger', async () => {
  const resposta = await fetch(`${base}/`);

  assert.equal(resposta.status, 200);
  assert.deepEqual(await resposta.json(), {
    nome: 'MercadoÁgil 2.0',
  });
});
