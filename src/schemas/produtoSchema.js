import { z } from 'zod';

const idPositivoSchema = z.coerce
  .number({ message: 'O ID deve ser um número válido.' })
  .int('O ID deve ser um número inteiro.')
  .positive('O ID deve ser maior que zero.');

export const produtoIdParamSchema = z.object({
  id: idPositivoSchema,
});

export const produtoListagemQuerySchema = z.object({
  busca: z.string().trim().optional(),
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
    .positive('O preço do produto deve ser maior que zero.'),
  estoque: z.coerce
    .number({ message: 'O estoque deve ser um número.' })
    .int('O estoque deve ser um número inteiro.')
    .min(0, 'O estoque deve ser maior ou igual a zero.'),
  categoria_id: idPositivoSchema,
  vendedor_id: idPositivoSchema,
});

export const produtoCriarSchema = produtoCamposSchema.extend({
  estoque: produtoCamposSchema.shape.estoque.default(0),
});

export const produtoAtualizarSchema = produtoCamposSchema
  .partial()
  .refine((dados) => Object.keys(dados).length > 0, {
    message: 'Informe ao menos um campo para atualizar o produto.',
  });

export const produtoSchema = z.object({
  id: z.number().int().positive().optional(),
  nome: z
    .string({ message: 'O nome do produto é obrigatório.' })
    .trim()
    .min(2, 'O nome deve ter pelo menos 2 caracteres.')
    .max(150, 'O nome deve ter no máximo 150 caracteres.'),
  preco: z.coerce
    .number({ message: 'O preço é obrigatório.' })
    .finite('O preço deve ser um número válido.')
    .positive('O preço do produto deve ser maior que zero.'),
  estoque: z.coerce
    .number()
    .int('O estoque deve ser um número inteiro.')
    .min(0, 'O estoque deve ser maior ou igual a zero.')
    .optional()
    .default(0),
  categoria: z.string().trim().min(1, 'Categoria inválida.').optional(),
  categoria_id: idPositivoSchema.optional(),
  vendedorId: idPositivoSchema.optional(),
  vendedor_id: idPositivoSchema.optional(),
});
