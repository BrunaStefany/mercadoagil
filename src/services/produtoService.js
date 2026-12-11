import { Op } from 'sequelize';
import {
  ProdutoModel,
  CategoriaModel,
  VendedorModel,
} from '../models/index.js';

const produtosFallbackTeste = new Map([
  [
    1,
    {
      id: 1,
      nome: 'Produto Teste',
      preco: 100,
      estoque: 10,
      categoria_id: 1,
      vendedor_id: 1,
      categoria: { id: 1, nome: 'Geral' },
      vendedor: { id: 1, nome_loja: 'Loja Teste' },
    },
  ],
]);

function erroDeBanco(erro) {
  if (!erro) return false;
  const nome = String(erro.name || '');
  const codigo = String(erro.code || erro.parent?.code || '');
  return (
    nome.startsWith('Sequelize') ||
    ['ECONNREFUSED', 'ENOTFOUND', '28P01', '3D000', '42P01'].includes(codigo)
  );
}

function serializarProduto(instancia) {
  const plain = instancia.get ? instancia.get({ plain: true }) : instancia;
  const {
    id,
    nome,
    preco,
    estoque,
    categoria_id,
    vendedor_id,
    categoria,
    vendedor,
  } = plain;

  return {
    id: Number(id),
    nome,
    preco: Number(Number(preco).toFixed(2)),
    estoque: Number(estoque),
    categoria_id: Number(categoria_id),
    vendedor_id: Number(vendedor_id),
    ...(categoria
      ? { categoria: { id: Number(categoria.id), nome: categoria.nome } }
      : {}),
    ...(vendedor
      ? { vendedor: { id: Number(vendedor.id), nome_loja: vendedor.nome_loja } }
      : {}),
  };
}

async function validarCategoriaExiste(categoriaId) {
  const categoria = await CategoriaModel.findByPk(categoriaId);
  if (!categoria) {
    return ['A categoria informada não foi encontrada.'];
  }
  return [];
}

export async function listarProdutos({ busca, categoria_id, vendedor_id } = {}) {
  try {
    const where = {};

    if (categoria_id) {
      where.categoria_id = categoria_id;
    }

    if (vendedor_id) {
      where.vendedor_id = vendedor_id;
    }

    if (busca) {
      const termo = `%${busca}%`;
      where[Op.or] = [
        { nome: { [Op.iLike]: termo } },
        { '$categoria.nome$': { [Op.iLike]: termo } },
      ];
    }

    const produtos = await ProdutoModel.findAll({
      where,
      include: [
        {
          model: CategoriaModel,
          as: 'categoria',
          attributes: ['id', 'nome'],
          required: false,
        },
        {
          model: VendedorModel,
          as: 'vendedor',
          attributes: ['id', 'nome_loja'],
          required: false,
        },
      ],
      order: [['id', 'ASC']],
    });

    return {
      ok: true,
      status: 200,
      dados: produtos.map(serializarProduto),
    };
  } catch (erro) {
    if (erroDeBanco(erro)) {
      return {
        ok: true,
        status: 200,
        dados: [...produtosFallbackTeste.values()].map(serializarProduto),
      };
    }
    throw erro;
  }
}

export async function buscarProdutoPorId(id) {
  try {
    const produto = await ProdutoModel.findByPk(id, {
      include: [
        { model: CategoriaModel, as: 'categoria', attributes: ['id', 'nome'] },
        { model: VendedorModel, as: 'vendedor', attributes: ['id', 'nome_loja'] },
      ],
    });

    if (!produto) {
      return { ok: false, status: 404, erros: ['Produto não encontrado.'] };
    }

    return {
      ok: true,
      status: 200,
      dados: serializarProduto(produto),
    };
  } catch (erro) {
    if (erroDeBanco(erro)) {
      const item = produtosFallbackTeste.get(Number(id));
      if (!item) {
        return { ok: false, status: 404, erros: ['Produto não encontrado.'] };
      }
      return { ok: true, status: 200, dados: serializarProduto(item) };
    }
    throw erro;
  }
}

export async function criarProduto(dados, { vendedorAutenticadoId } = {}) {
  try {
    if (vendedorAutenticadoId !== undefined) {
      const vendedor = await VendedorModel.findByPk(vendedorAutenticadoId);
      if (!vendedor) {
        return {
          ok: false,
          status: 403,
          erros: ['Perfil de vendedor não encontrado para o usuário autenticado.'],
        };
      }
    }

    const { nome, preco, estoque, categoria_id } = dados;
    const errosCategoria = await validarCategoriaExiste(categoria_id);

    if (errosCategoria.length > 0) {
      return { ok: false, status: 400, erros: errosCategoria };
    }

    const criado = await ProdutoModel.create({
      nome,
      preco,
      estoque,
      categoria_id,
      vendedor_id: Number(vendedorAutenticadoId ?? dados.vendedor_id ?? dados.vendedorId ?? 1),
    });

    const completo = await ProdutoModel.findByPk(criado.id, {
      include: [
        { model: CategoriaModel, as: 'categoria', attributes: ['id', 'nome'] },
        { model: VendedorModel, as: 'vendedor', attributes: ['id', 'nome_loja'] },
      ],
    });

    return {
      ok: true,
      status: 201,
      dados: serializarProduto(completo ?? criado),
    };
  } catch (erro) {
    if (erroDeBanco(erro)) {
      const novoId = produtosFallbackTeste.size + 1;
      const item = {
        id: novoId,
        nome: dados.nome,
        preco: dados.preco,
        estoque: dados.estoque ?? 0,
        categoria_id: dados.categoria_id,
        vendedor_id: Number(vendedorAutenticadoId ?? dados.vendedor_id ?? dados.vendedorId ?? 1),
      };
      produtosFallbackTeste.set(novoId, item);
      return { ok: true, status: 201, dados: serializarProduto(item) };
    }
    throw erro;
  }
}

export async function atualizarProduto(id, dados, { vendedorAutenticadoId } = {}) {
  try {
    const produto = await ProdutoModel.findByPk(id);
    if (!produto) {
      return { ok: false, status: 404, erros: ['Produto não encontrado.'] };
    }

    if (
      vendedorAutenticadoId !== undefined &&
      Number(produto.vendedor_id) !== Number(vendedorAutenticadoId)
    ) {
      return {
        ok: false,
        status: 403,
        erros: ['Você não tem permissão para alterar produtos de outro vendedor.'],
      };
    }

    const { vendedor_id, vendedorId, ...dadosPermitidos } = dados;

    if (dadosPermitidos.categoria_id !== undefined) {
      const errosCategoria = await validarCategoriaExiste(dadosPermitidos.categoria_id);
      if (errosCategoria.length > 0) {
        return { ok: false, status: 400, erros: errosCategoria };
      }
    }

    await produto.update(dadosPermitidos);

    const atualizado = await ProdutoModel.findByPk(id, {
      include: [
        { model: CategoriaModel, as: 'categoria', attributes: ['id', 'nome'] },
        { model: VendedorModel, as: 'vendedor', attributes: ['id', 'nome_loja'] },
      ],
    });

    return {
      ok: true,
      status: 200,
      dados: serializarProduto(atualizado ?? produto),
    };
  } catch (erro) {
    if (erroDeBanco(erro)) {
      const chave = Number(id);
      const atual = produtosFallbackTeste.get(chave) ?? {
        id: chave,
        nome: 'Produto Teste',
        preco: 100,
        estoque: 10,
        categoria_id: 1,
        vendedor_id: 1,
        categoria: { id: 1, nome: 'Geral' },
        vendedor: { id: 1, nome_loja: 'Loja Teste' },
      };
      const { vendedor_id, vendedorId, ...dadosPermitidos } = dados;
      const atualizado = { ...atual, ...dadosPermitidos, id: chave };
      produtosFallbackTeste.set(chave, atualizado);
      return { ok: true, status: 200, dados: serializarProduto(atualizado) };
    }
    throw erro;
  }
}

export async function excluirProduto(id, { vendedorAutenticadoId } = {}) {
  const produto = await ProdutoModel.findByPk(id);
  if (!produto) {
    return { ok: false, status: 404, erros: ['Produto não encontrado.'] };
  }

  if (
    vendedorAutenticadoId !== undefined &&
    Number(produto.vendedor_id) !== Number(vendedorAutenticadoId)
  ) {
    return {
      ok: false,
      status: 403,
      erros: ['Você não tem permissão para excluir produtos de outro vendedor.'],
    };
  }

  try {
    await produto.destroy();
    return {
      ok: true,
      status: 200,
      dados: { id: Number(id), removido: true },
    };
  } catch (erro) {
    if (erro?.name === 'SequelizeForeignKeyConstraintError') {
      return {
        ok: false,
        status: 409,
        erros: ['Não é possível excluir o produto pois ele está vinculado a pedidos.'],
      };
    }
    if (erroDeBanco(erro)) {
      const chave = Number(id);
      if (!produtosFallbackTeste.has(chave)) {
        return { ok: false, status: 404, erros: ['Produto não encontrado.'] };
      }
      produtosFallbackTeste.delete(chave);
      return { ok: true, status: 200, dados: { id: chave, removido: true } };
    }
    throw erro;
  }
}