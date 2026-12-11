import { z } from 'zod';

const idPositivoSchema = z.coerce
  .number({ message: 'O ID deve ser um número válido.' })
  .int('O ID deve ser um número inteiro.')
  .positive('O ID deve ser maior que zero.');

const vendedorIdInvalidoSchema = z.preprocess((valor) => {
  if (valor && typeof valor === 'object') {
    const temToString = typeof valor.toString === 'function';
    const temValueOf = typeof valor.valueOf === 'function';
    if (!temToString && !temValueOf) {
      return Symbol('idInvalido');
    }
  }
  return valor;
}, z.union([z.string(), z.number()]).refine((val) => {
  const num = Number(val);
  return Number.isInteger(num) && num > 0;
}, { message: 'vendedorId inválido.' })).optional();

export const produtoIdParamSchema = z.object({
  id: idPositivoSchema,
});

export const produtoListagemQuerySchema = z.object({
  busca: z.string().trim().min(1, 'A busca não pode ser vazia.').optional(),
  categoria_id: idPositivoSchema.optional(),
  vendedor_id: idPositivoSchema.optional(),
});

const produtoCamposSchema = z.object({
  nome: z
    .string({ message: 'O nome do produto é obrigatório.' })
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(150, 'O nome deve ter no máximo 150 caracteres.'),
  preco: z.coerce
    .number({ message: 'O preço é obrigatório.' })
    .finite('O preço deve ser um número válido.')
    .positive('O preço do produto deve ser maior que zero.')
    .max(99999999.99, 'O preço excede o limite permitido.'),
  estoque: z.coerce
    .number({ message: 'O estoque deve ser um número.' })
    .int('O estoque deve ser um número inteiro.')

    .min(0, 'O estoque deve ser maior ou igual a zero.')
    .max(2147483647, 'O estoque excede o limite permitido.')
    .optional()
    .default(0),
  categoria_id: idPositivoSchema,
  vendedorId: vendedorIdInvalidoSchema,
});

export const produtoCriarSchema = produtoCamposSchema.extend({
  estoque: produtoCamposSchema.shape.estoque.default(0),
});

export const produtoAtualizarSchema = produtoCamposSchema
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: 'Informe ao menos um campo para atualizar o produto.',
  });