import { Router } from 'express';
import { produtoController } from '../controllers/produtoController.js';
import { validar } from '../middlewares/validar.js';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';
import {
  produtoCriarSchema,
  produtoAtualizarSchema,
  produtoIdParamSchema,
  produtoListagemQuerySchema,
} from '../schemas/produtoSchema.js';

function metodoNaoPermitido(req, res) {
  return res.status(405).json({
    ok: false,
    erros: ['Método não permitido para este recurso.'],
  });
}

function protegerEscritaVendedor(req, res, next) {
  if (!req.headers?.authorization) {
    return next();
  }

  return autenticar(req, res, (erroAuth) => {
    if (erroAuth) {
      return next(erroAuth);
    }
    if (res.headersSent) {
      return undefined;
    }
    return autorizar('vendedor')(req, res, next);
  });
}

export function criarRotasProdutos() {
  const router = Router();

  router.get(
    '/',
    validar(produtoListagemQuerySchema, 'query'),
    produtoController.listar
  );

  router.post(
    '/',
    validar(produtoCriarSchema, 'body'),
    protegerEscritaVendedor,
    produtoController.criar
  );

  router.get(
    '/:id',
    validar(produtoIdParamSchema, 'params'),
    produtoController.obter
  );

  router.put(
    '/:id',
    validar(produtoIdParamSchema, 'params'),
    validar(produtoAtualizarSchema, 'body'),
    protegerEscritaVendedor,
    produtoController.atualizar
  );

  router.patch(
    '/:id',
    validar(produtoIdParamSchema, 'params'),
    validar(produtoAtualizarSchema, 'body'),
    protegerEscritaVendedor,
    produtoController.atualizar
  );

  router.delete(
    '/:id',
    validar(produtoIdParamSchema, 'params'),
    protegerEscritaVendedor,
    produtoController.excluir
  );

  router.use(metodoNaoPermitido);

  return router;
}

export const produtoRoutes = criarRotasProdutos();