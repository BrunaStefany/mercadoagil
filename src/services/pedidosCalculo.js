// Ponte entre o banco e as regras de negócio herdadas.
//
// Recebe o pedido lido pelo pedidosRepository e monta a classe Pedido, que
// calcula subtotal, descontos (ordem e teto de 30%), frete, tributos, comissão
// e repasses. Nenhuma regra é reescrita aqui: só se reaproveita o que existe.
import { CupomDesconto } from '../models/CupomDesconto.js';
import { Estoque } from '../models/Estoque.js';
import { Pedido } from '../models/Pedido.js';
import { aplicarCupons } from './descontos.js';

// Cupom do banco -> CupomDesconto (classe com as regras de validade e cálculo).
export const paraCupomDesconto = (cupom) => new CupomDesconto({
  codigo: cupom.codigo,
  tipo: cupom.tipo,
  valor: cupom.valor,
  validade: new Date(cupom.validade),
  valorMinimo: cupom.valorMinimo,
  cumulativo: cupom.cumulativo,
});

/**
 * Calcula os valores de um pedido vindo do banco.
 * Devolve o resumo da classe Pedido + `descontosPorCupom` (quanto cada cupom
 * descontou, para gravar em pedidos_cupons.valor_desconto_aplicado).
 * Cupom inativo, vencido ou abaixo do mínimo gera conflito (regra de negócio, 409).
 */
export function calcularPedido(registro) {
  // O Estoque em memória não é usado aqui: no banco, a baixa é feita pelo repositório.
  const pedido = new Pedido({
    id: registro.id,
    clienteId: registro.clienteId,
    regiao: registro.regiao,
    estoque: new Estoque(),
  });

  const errosItens = registro.itens.flatMap((item) => pedido.adicionarItem(item).erros ?? []);
  if (errosItens.length) return { ok: false, erros: errosItens, motivo: 'validacao' };

  const inativos = registro.cupons.filter(({ ativo }) => ativo === false).map(({ codigo }) => `Cupom ${codigo} está inativo.`);
  if (inativos.length) return { ok: false, erros: inativos, motivo: 'conflito' };

  const cupons = registro.cupons.map(paraCupomDesconto);
  const errosCupons = cupons.flatMap((cupom) => pedido.aplicarCupom(cupom).erros ?? []);
  if (errosCupons.length) return { ok: false, erros: errosCupons, motivo: 'conflito' };

  const resumo = pedido.resumo();
  if (!resumo.ok) return { ...resumo, motivo: 'conflito' };

  const detalhe = cupons.length ? aplicarCupons(cupons, resumo.dados.subtotal) : { dados: { descontos: [] } };
  return {
    ok: true,
    dados: {
      ...resumo.dados,
      descontosPorCupom: detalhe.dados.descontos.map(({ codigo, valor }) => ({ codigo, valor })),
    },
  };
}
