import { QueryTypes } from 'sequelize';
import { sequelize } from '../models/index.js';

const CTE = `
  WITH itens_confirmados AS (
    SELECT i.pedido_id, i.produto_id, i.vendedor_id, i.categoria_id, i.quantidade,
           ROUND(i.quantidade * i.preco_unitario::numeric, 2) AS bruto,
           ROUND(ROUND(i.quantidade * i.preco_unitario::numeric, 2) * i.comissao::numeric, 2) AS comissao
    FROM itens_pedido i
    JOIN pedidos p ON p.id = i.pedido_id
    WHERE p.status = 'confirmado'
      AND (:inicio::date IS NULL OR p.criado_em >= :inicio::date)
      AND (:fim::date IS NULL OR p.criado_em < :fim::date + 1)
      AND (:vendedorId::int IS NULL OR i.vendedor_id = :vendedorId::int)
  )`;

const num = (v) => Number(v ?? 0);
const run = (sql, replacements) =>
  sequelize.query(sql, { replacements, type: QueryTypes.SELECT });

async function resumo(r) {
 
  const sql = r.vendedorId
    ? `${CTE}
       SELECT COALESCE(SUM(bruto), 0) AS faturamento,
              COUNT(DISTINCT pedido_id) AS quantidade
       FROM itens_confirmados`
    : `SELECT COALESCE(SUM(p.total), 0) AS faturamento, COUNT(*) AS quantidade
       FROM pedidos p
       WHERE p.status = 'confirmado'
         AND (:inicio::date IS NULL OR p.criado_em >= :inicio::date)
         AND (:fim::date IS NULL OR p.criado_em < :fim::date + 1)`;
  const [row] = await run(sql, r);
  const faturamento = num(row.faturamento);
  const quantidade = num(row.quantidade);
  return {
    faturamento,
    quantidade,
    ticketMedio: quantidade ? Math.round((faturamento / quantidade) * 100) / 100 : 0,
  };
}

async function porCategoria(r) {
  const rows = await run(
    `${CTE}
     SELECT c.id, c.nome, SUM(ic.bruto) AS faturamento
     FROM itens_confirmados ic
     JOIN categorias c ON c.id = ic.categoria_id
     GROUP BY c.id, c.nome
     ORDER BY faturamento DESC`, r);
  return rows.map((x) => ({ id: x.id, categoria: x.nome, faturamento: num(x.faturamento) }));
}

async function repasse(r) {
  const rows = await run(
    `${CTE}
     SELECT v.id, v.cnpj, v.nome,
            SUM(ic.bruto) AS bruto,
            SUM(ic.comissao) AS comissao,
            SUM(ic.bruto) - SUM(ic.comissao) AS repasse
     FROM itens_confirmados ic
     JOIN vendedores v ON v.id = ic.vendedor_id
     GROUP BY v.id, v.cnpj, v.nome
     ORDER BY repasse DESC`, r);
  return rows.map((x) => ({
    id: x.id, cnpj: x.cnpj, nome: x.nome,
    bruto: num(x.bruto), comissao: num(x.comissao), repasse: num(x.repasse),
  }));
}

async function top3(r) {
  const rows = await run(
    `${CTE}
     SELECT pr.id, pr.nome, SUM(ic.quantidade) AS quantidade, SUM(ic.bruto) AS faturamento
     FROM itens_confirmados ic
     JOIN produtos pr ON pr.id = ic.produto_id
     GROUP BY pr.id, pr.nome
     ORDER BY quantidade DESC, faturamento DESC, pr.id
     LIMIT 3`, r);
  return rows.map((x) => ({
    id: x.id, produto: x.nome, quantidade: num(x.quantidade), faturamento: num(x.faturamento),
  }));
}

export async function consultar(filtros, usuario) {
  let vendedorId = filtros.vendedorId ?? null;

  if (usuario.papel === 'vendedor') {
    if (vendedorId && Number(vendedorId) !== Number(usuario.vendedorId)) {
      const erro = new Error('Vendedor não pode consultar relatório de outro vendedor');
      erro.status = 403;
      throw erro;
    }
    vendedorId = usuario.vendedorId;
  }

  const r = { inicio: filtros.inicio ?? null, fim: filtros.fim ?? null, vendedorId };

  const [res, categorias, repasses, top] = await Promise.all([
    resumo(r), porCategoria(r), repasse(r), top3(r),
  ]);
  return { ...res, porCategoria: categorias, repassePorVendedor: repasses, top3: top };
}

export async function consultarRepasse(filtros, usuario) {
  const { repassePorVendedor } = await consultar(filtros, usuario);
  return repassePorVendedor;
}