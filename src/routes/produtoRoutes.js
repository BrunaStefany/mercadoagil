import { Router } from 'express';
import { criarProdutoController } from '../controllers/produtoController.js';
import { validar } from '../middlewares/validar.js';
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

export function criarRotasProdutos(marketplace) {
  const router = Router();
  const controlador = criarProdutoController(marketplace);

  router.get('/', validar({ query: produtoListagemQuerySchema }), controlador.listar);
  router.post('/', validar({ body: produtoCriarSchema }), controlador.criar);
  router.get('/:id', validar({ params: produtoIdParamSchema }), controlador.obter);
  router.put(
    '/:id',
    validar({ params: produtoIdParamSchema, body: produtoAtualizarSchema }),
    controlador.atualizar
  );
  router.patch(
    '/:id',
    validar({ params: produtoIdParamSchema, body: produtoAtualizarSchema }),
    controlador.atualizar
  );
  router.delete('/:id', validar({ params: produtoIdParamSchema }), controlador.excluir);
  router.use(metodoNaoPermitido);

  return router;
}
