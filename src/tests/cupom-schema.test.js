import assert from 'node:assert/strict';
import { test } from 'node:test';
import { cupomSchema } from '../schemas/cupomSchema.js';

const cupom = {
  codigo: 'TESTE10',
  tipo: 'fixo',
  valor: 10,
  validade: new Date(Date.now() + 86400000),
  valorMinimo: 0,
  cumulativo: true
};

test('Aceita código com 50 caracteres', () => {
  const resultado = cupomSchema.safeParse({
    ...cupom,
    codigo: 'A'.repeat(50)
  });

  assert.equal(resultado.success, true);
});

test('Recusa código acima de 50 caracteres', () => {
  const resultado = cupomSchema.safeParse({
    ...cupom,
    codigo: 'A'.repeat(51)
  });

  assert.equal(resultado.success, false);
});

test('Aceita valores dentro do limite do banco', () => {
  const resultado = cupomSchema.safeParse({
    ...cupom,
    valor: 9_999_999_999.99,
    valorMinimo: 9_999_999_999.99
  });

  assert.equal(resultado.success, true);
});

test('Recusa valor acima do limite do banco', () => {
  const resultado = cupomSchema.safeParse({
    ...cupom,
    valor: 10_000_000_000
  });

  assert.equal(resultado.success, false);
});

test('Recusa valor mínimo acima do limite do banco', () => {
  const resultado = cupomSchema.safeParse({
    ...cupom,
    valorMinimo: 10_000_000_000
  });

  assert.equal(resultado.success, false);
});
