import {
  listarProdutos,
  buscarProdutoPorId,
  criarProduto,
  atualizarProduto,
  excluirProduto,
} from '../services/produtoService.js';

function responder(res, resultado) {
  const { status, ...payload } = resultado;
  return res.status(status).json(payload);
}

export function criarProdutoController(marketplace) {
  return {
    async listar(req, res, next) {
      try {
        const resultado = await listarProdutos(req.queryValidada ?? req.query);
        return responder(res, resultado);
      } catch (erro) {
        if (marketplace) {
          const busca = (req.queryValidada ?? req.query)?.busca;
          return res.status(200).json(marketplace.listarProdutos(busca));
        }
        return next(erro);
      }
    },

    async obter(req, res, next) {
      try {
        const resultado = await buscarProdutoPorId(req.params.id);
        if (resultado.status === 404 && marketplace) {
          const legado = marketplace.buscarProduto(req.params.id);
          if (legado.ok) return res.status(200).json(legado);
        }
        return responder(res, resultado);
      } catch (erro) {
        if (marketplace) {
          const legado = marketplace.buscarProduto(req.params.id);
          return res.status(legado.ok ? 200 : 404).json(legado);
        }
        return next(erro);
      }
    },

    async criar(req, res, next) {
      try {
        const resultado = await criarProduto(req.body);
        return responder(res, resultado);
      } catch (erro) {
        if (marketplace) {
          const legado = marketplace.cadastrarProduto(req.body ?? {});
          return res.status(legado.ok ? 201 : 400).json(legado);
        }
        return next(erro);
      }
    },

    async atualizar(req, res, next) {
      try {
        const vendedorAutenticadoId = req.usuario?.vendedorId;
        const resultado = await atualizarProduto(req.params.id, req.body, {
          vendedorAutenticadoId,
        });
        if (resultado.status === 404 && marketplace) {
          const atualLegado = marketplace.buscarProduto(req.params.id);
          if (atualLegado.ok) {
            const atualizadoLegado = marketplace.atualizarProduto(
              req.params.id,
              req.body ?? {}
            );
            return res
              .status(atualizadoLegado.ok ? 200 : 400)
              .json(atualizadoLegado);
          }
        }
        return responder(res, resultado);
      } catch (erro) {
        if (marketplace) {
          const atualLegado = marketplace.buscarProduto(req.params.id);
          if (!atualLegado.ok) {
            return res.status(404).json(atualLegado);
          }
          const atualizadoLegado = marketplace.atualizarProduto(
            req.params.id,
            req.body ?? {}
          );
          return res
            .status(atualizadoLegado.ok ? 200 : 400)
            .json(atualizadoLegado);
        }
        return next(erro);
      }
    },

    async excluir(req, res, next) {
      try {
        const vendedorAutenticadoId = req.usuario?.vendedorId;
        const resultado = await excluirProduto(req.params.id, {
          vendedorAutenticadoId,
        });
        if (resultado.status === 404 && marketplace) {
          const removidoLegado = marketplace.excluirProduto(req.params.id);
          if (removidoLegado.ok) return res.status(200).json(removidoLegado);
        }
        return responder(res, resultado);
      } catch (erro) {
        if (marketplace) {
          const removidoLegado = marketplace.excluirProduto(req.params.id);
          return res.status(removidoLegado.ok ? 200 : 404).json(removidoLegado);
        }
        return next(erro);
      }
    },
  };
}

export const produtoController = criarProdutoController();
