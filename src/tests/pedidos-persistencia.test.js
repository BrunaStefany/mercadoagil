// Persistência de pedidos com Sequelize + PostgreSQL (issue #13, apoio a #15 e #20).
//
// Roda contra um PostgreSQL de verdade em memória (PGlite), com as migrations
// e os seeders reais do projeto. Seeds usados:
//   cliente 1 = Ana Souza (Nordeste) | cliente 2 = Bruno Lima (Sudeste)
//   produto 1 = Mouse R$ 120 (eletronicos) | produto 4 = Livro de JavaScript R$ 80 (livros)
//   todos os produtos começam com estoque 10
//   cupom 1 = BEMVINDO10 (10%) | cupom 2 = PDA15 (R$ 15, mínimo R$ 50) | cupom 3 = FRETEZERO
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { subirBancoDeTeste } from './support/bancoPostgresTeste.js';

const ANA = 1;
const MOUSE = 1;
const LIVRO_JS = 4;
const BEMVINDO10 = 1;
const PDA15 = 2;

let banco;
let repo;
let calcularPedido;

const estoqueDe = async (produtoId) => (await banco.ProdutoModel.findByPk(produtoId)).estoque;

before(async () => {
  banco = await subirBancoDeTeste();
  repo = await import('../repositories/pedidosRepository.js');
  ({ calcularPedido } = await import('../services/pedidosCalculo.js'));
});

after(async () => {
  await banco?.desligar();
});

describe('Migrations e relacionamentos', () => {
  test('cria pedidos, itens_pedido e pedidos_cupons com as chaves do DER', async () => {
    const [colunas] = await banco.sequelize.query(`
      SELECT table_name, column_name
        FROM information_schema.columns
       WHERE table_name IN ('pedidos', 'itens_pedido', 'pedidos_cupons')
       ORDER BY table_name, ordinal_position
    `);
    const porTabela = colunas.reduce(
      (acc, { table_name: tabela, column_name: coluna }) => ({ ...acc, [tabela]: [...(acc[tabela] ?? []), coluna] }),
      {}
    );
    assert.deepEqual(porTabela.pedidos, [
      'id', 'cliente_id', 'status', 'subtotal', 'descontos', 'frete', 'total', 'criado_em', 'atualizado_em',
    ]);
    assert.deepEqual(porTabela.itens_pedido, ['id', 'pedido_id', 'produto_id', 'quantidade', 'preco_unitario']);
    assert.deepEqual(porTabela.pedidos_cupons, ['pedido_id', 'cupom_id', 'valor_desconto_aplicado']);
  });

  test('associações recuperam cliente, itens, produtos e cupons do pedido', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    await repo.vincularCupom(criado.dados.id, 'BEMVINDO10');

    const pedido = await banco.PedidoModel.findByPk(criado.dados.id, {
      include: ['cliente', { association: 'itens', include: ['produto'] }, 'cupons'],
    });
    assert.equal(pedido.cliente.nome, 'Ana Souza');
    assert.equal(pedido.itens[0].produto.nome, 'Mouse');
    assert.equal(pedido.cupons[0].codigo, 'BEMVINDO10');

    const cliente = await banco.ClienteModel.findByPk(ANA, { include: ['pedidos'] });
    assert.ok(cliente.pedidos.some(({ id }) => Number(id) === criado.dados.id));
    const cupom = await banco.CupomModel.findByPk(BEMVINDO10, { include: ['pedidos'] });
    assert.ok(cupom.pedidos.some(({ id }) => Number(id) === criado.dados.id));
  });

  test('o banco recusa status inválido, quantidade zero e cupom repetido', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    const { id } = criado.dados;

    await assert.rejects(banco.sequelize.query(`UPDATE pedidos SET status = 'pago' WHERE id = ${id}`), /pedidos_status_valido/);
    await assert.rejects(
      banco.sequelize.query(`UPDATE itens_pedido SET quantidade = 0 WHERE pedido_id = ${id}`),
      /itens_pedido_quantidade_positiva/
    );
    await repo.vincularCupom(id, 'BEMVINDO10');
    await assert.rejects(
      banco.PedidoCupomModel.create({ pedido_id: id, cupom_id: BEMVINDO10 }),
      { name: 'SequelizeUniqueConstraintError' }
    );
  });

  test('chaves estrangeiras: cupom usado e produto vendido não podem ser apagados', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    await repo.vincularCupom(criado.dados.id, 'PDA15');

    await assert.rejects(banco.CupomModel.destroy({ where: { id: PDA15 } }), /foreign key/i);
    await assert.rejects(banco.ProdutoModel.destroy({ where: { id: MOUSE } }), /foreign key/i);
  });
});

describe('Preço da compra', () => {
  test('o item guarda o preço do momento da compra, mesmo que o produto mude depois', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: LIVRO_JS, quantidade: 1 }] });
    await banco.ProdutoModel.update({ preco: 999 }, { where: { id: LIVRO_JS } });

    const pedido = await repo.buscarPedido(criado.dados.id);
    assert.equal(pedido.itens[0].precoUnitario, 80);
    await banco.ProdutoModel.update({ preco: 80 }, { where: { id: LIVRO_JS } }); // restaura para os próximos testes
  });

  test('adicionar o mesmo produto soma a quantidade e mantém o preço original', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    await banco.ProdutoModel.update({ preco: 130 }, { where: { id: MOUSE } });
    const atualizado = await repo.adicionarItem(criado.dados.id, { produtoId: MOUSE, quantidade: 2 });
    await banco.ProdutoModel.update({ preco: 120 }, { where: { id: MOUSE } });

    assert.equal(atualizado.dados.itens.length, 1);
    assert.equal(atualizado.dados.itens[0].quantidade, 3);
    assert.equal(atualizado.dados.itens[0].precoUnitario, 120);
  });

  test('produto inexistente é recusado e nada é gravado', async () => {
    const antes = await banco.PedidoModel.count();
    const resposta = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: 999, quantidade: 1 }] });
    assert.equal(resposta.ok, false);
    assert.equal(resposta.motivo, 'nao_encontrado');
    assert.equal(await banco.PedidoModel.count(), antes);
  });

  test('a leitura do pedido não traz o CPF do cliente', async () => {
    const [primeiro] = await repo.listarPedidos({ clienteId: ANA });
    assert.equal(JSON.stringify(primeiro).includes('12345678909'), false);
  });
});

describe('Validação da combinação de cupons no banco', () => {
  test('terceiro cupom cumulativo é recusado sem gravar o vínculo', async () => {
    const extra = await banco.CupomModel.create({
      codigo: 'CUMULATIVO-TESTE',
      tipo: 'fixo',
      valor: 5,
      valido_ate: new Date(Date.now() + 86_400_000),
      valor_minimo_pedido: 0,
      cumulativo: true,
      ativo: true,
    });
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    const id = criado.dados.id;
    assert.equal((await repo.vincularCupom(id, 'BEMVINDO10')).ok, true);
    assert.equal((await repo.vincularCupom(id, 'PDA15')).ok, true);

    const recusado = await repo.vincularCupom(id, extra.codigo);
    assert.equal(recusado.motivo, 'conflito');
    assert.match(recusado.erros.join(' '), /Máximo de 2 cupons/);
    assert.equal(await banco.PedidoCupomModel.count({ where: { pedido_id: id } }), 2);
    assert.equal(await banco.PedidoCupomModel.count({ where: { pedido_id: id, cupom_id: extra.id } }), 0);
  });

  test('cupom exclusivo permanece sozinho e não se junta a outro cupom', async () => {
    for (const [primeiro, segundo] of [['FRETEZERO', 'BEMVINDO10'], ['BEMVINDO10', 'FRETEZERO']]) {
      const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
      const id = criado.dados.id;
      assert.equal((await repo.vincularCupom(id, primeiro)).ok, true);
      const recusado = await repo.vincularCupom(id, segundo);
      assert.equal(recusado.motivo, 'conflito');
      assert.match(recusado.erros.join(' '), /não é cumulativo/);

      const pedido = await repo.buscarPedido(id);
      assert.deepEqual(pedido.cupons.map(({ codigo }) => codigo), [primeiro]);
      assert.deepEqual([pedido.status, pedido.subtotal, pedido.descontos, pedido.frete, pedido.total], ['aberto', 0, 0, 0, 0]);
    }
  });
});

describe('Confirmação e cancelamento no banco', () => {
  test('pedido de R$ 193,00: valores, descontos por cupom e baixa no estoque', async (contexto) => {
    const mouseAntes = await estoqueDe(MOUSE);
    const livroAntes = await estoqueDe(LIVRO_JS);

    const criado = await repo.criarPedido({
      clienteId: ANA,
      itens: [{ produtoId: MOUSE, quantidade: 1 }, { produtoId: LIVRO_JS, quantidade: 1 }],
    });
    const consultas = contexto.mock.method(banco.PedidoModel, 'findByPk');
    const buscaCupom = contexto.mock.method(banco.CupomModel, 'findOne');
    const gravacaoCupom = contexto.mock.method(banco.PedidoCupomModel, 'create');

    function conferirLeituraBloqueada(inicio) {
      const [bloqueio, leitura] = consultas.mock.calls.slice(inicio);
      const opcoes = bloqueio.arguments[1];
      assert.equal(opcoes.lock, opcoes.transaction.LOCK.UPDATE);
      assert.equal(leitura.arguments[1].transaction, opcoes.transaction);
      assert.ok(leitura.arguments[1].include.some(({ as }) => as === 'vinculosCupons'));
      return opcoes.transaction;
    }

    for (const codigo of ['BEMVINDO10', 'PDA15']) {
      const inicio = consultas.mock.calls.length;
      assert.equal((await repo.vincularCupom(criado.dados.id, codigo)).ok, true);
      const transacao = conferirLeituraBloqueada(inicio);
      assert.equal(buscaCupom.mock.calls.at(-1).arguments[0].transaction, transacao);
      assert.equal(gravacaoCupom.mock.calls.at(-1).arguments[1].transaction, transacao);
    }

    const calculo = calcularPedido(await repo.buscarPedido(criado.dados.id));
    assert.equal(calculo.dados.tributosAproximados, 14.4);
    assert.equal(calculo.dados.comissaoTotal, 21.6);
    assert.deepEqual(
      calculo.dados.repasses.map(({ vendedorId, valorRepasse }) => ({ vendedorId, valorRepasse })),
      [{ vendedorId: 1, valorRepasse: 110.4 }, { vendedorId: 2, valorRepasse: 68 }]
    );

    const inicio = consultas.mock.calls.length;
    const consultaEstoque = contexto.mock.method(banco.ProdutoModel, 'findAll');
    const confirmado = await repo.confirmarPedido(criado.dados.id);
    assert.equal(confirmado.ok, true);
    const transacao = conferirLeituraBloqueada(inicio);
    assert.ok(consultaEstoque.mock.calls.some(({ arguments: [opcoes] }) =>
      opcoes.transaction === transacao && opcoes.lock === transacao.LOCK.UPDATE
    ));
    const pedido = confirmado.dados;
    assert.equal(pedido.status, 'confirmado');
    assert.equal(pedido.subtotal, 200);
    assert.equal(pedido.descontos, 35);
    assert.equal(pedido.frete, 28);
    assert.equal(pedido.total, 193);
    assert.deepEqual(
      pedido.cupons.map(({ codigo, valorDescontoAplicado }) => ({ codigo, valorDescontoAplicado })),
      [{ codigo: 'BEMVINDO10', valorDescontoAplicado: 20 }, { codigo: 'PDA15', valorDescontoAplicado: 15 }]
    );

    assert.equal(await estoqueDe(MOUSE), mouseAntes - 1);
    assert.equal(await estoqueDe(LIVRO_JS), livroAntes - 1);
  });

  test('falta de estoque: lista todas as faltas e não baixa nenhum item', async () => {
    const mouseAntes = await estoqueDe(MOUSE);
    const livroAntes = await estoqueDe(LIVRO_JS);

    const criado = await repo.criarPedido({
      clienteId: ANA,
      itens: [{ produtoId: MOUSE, quantidade: 1 }, { produtoId: LIVRO_JS, quantidade: 50 }, { produtoId: 7, quantidade: 40 }],
    });
    const confirmacao = await repo.confirmarPedido(criado.dados.id);

    assert.equal(confirmacao.ok, false);
    assert.equal(confirmacao.motivo, 'conflito');
    assert.equal(confirmacao.erros.length, 2, 'as duas faltas aparecem juntas');
    assert.match(confirmacao.erros.join(' '), /Livro de JavaScript \(pedido 50, disponível \d+\)/);
    assert.match(confirmacao.erros.join(' '), /Alimento 1 \(pedido 40, disponível 10\)/);

    assert.equal(await estoqueDe(MOUSE), mouseAntes, 'o Mouse, que tinha estoque, também não sai');
    assert.equal(await estoqueDe(LIVRO_JS), livroAntes);
    assert.equal((await repo.buscarPedido(criado.dados.id)).status, 'aberto');
  });

  test('devolução: cancelar pedido confirmado devolve o estoque uma única vez', async () => {
    const livroAntes = await estoqueDe(LIVRO_JS);
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: LIVRO_JS, quantidade: 3 }] });
    await repo.confirmarPedido(criado.dados.id);
    assert.equal(await estoqueDe(LIVRO_JS), livroAntes - 3);

    const cancelado = await repo.cancelarPedido(criado.dados.id);
    assert.equal(cancelado.ok, true);
    assert.equal(cancelado.dados.status, 'cancelado');
    assert.equal(cancelado.dados.estoqueDevolvido, true);
    assert.equal(await estoqueDe(LIVRO_JS), livroAntes);

    const deNovo = await repo.cancelarPedido(criado.dados.id);
    assert.equal(deNovo.ok, false);
    assert.equal(deNovo.motivo, 'conflito');
    assert.equal(await estoqueDe(LIVRO_JS), livroAntes, 'sem devolução duplicada');
  });

  test('cancelar pedido aberto não mexe no estoque', async () => {
    const mouseAntes = await estoqueDe(MOUSE);
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 2 }] });
    const cancelado = await repo.cancelarPedido(criado.dados.id);
    assert.equal(cancelado.dados.estoqueDevolvido, false);
    assert.equal(await estoqueDe(MOUSE), mouseAntes);
  });

  test('pedido que não está aberto não aceita item, cupom nem nova confirmação', async () => {
    const criado = await repo.criarPedido({ clienteId: ANA, itens: [{ produtoId: MOUSE, quantidade: 1 }] });
    await repo.confirmarPedido(criado.dados.id);
    const { id } = criado.dados;

    assert.equal((await repo.adicionarItem(id, { produtoId: LIVRO_JS, quantidade: 1 })).motivo, 'conflito');
    assert.equal((await repo.vincularCupom(id, 'BEMVINDO10')).motivo, 'conflito');
    assert.equal((await repo.confirmarPedido(id)).motivo, 'conflito');
  });

  test('lista pedidos por cliente e por status', async () => {
    const confirmados = await repo.listarPedidos({ clienteId: ANA, status: 'confirmado' });
    assert.ok(confirmados.length >= 1);
    assert.ok(confirmados.every(({ status, clienteId }) => status === 'confirmado' && clienteId === ANA));
    assert.deepEqual(await repo.listarPedidos({ clienteId: 2 }), []);
  });
});

describe('Rollback', () => {
  test('desfazer as migrations remove todas as tabelas, inclusive as de pedidos', async () => {
    await banco.desfazerMigrations();
    const [{ quantidade }] = await banco.sequelize.query(
      "SELECT count(*)::int AS quantidade FROM information_schema.tables WHERE table_schema = 'public'",
      { type: banco.sequelize.QueryTypes.SELECT }
    );
    assert.equal(quantidade, 0);
  });
});
