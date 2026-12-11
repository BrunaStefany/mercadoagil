// Itens do pedido (DER: pedidos 1 ── N itens_pedido N ── 1 produtos).
//
// preco_unitario é o PREÇO DA COMPRA: copiado de produtos.preco quando o item
// entra no pedido. Se o preço do produto mudar depois, o pedido não muda.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('itens_pedido', {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      pedido_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'pedidos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE', // apagar o pedido apaga os itens
      },
      produto_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'produtos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // produto vendido não pode ser apagado
      },
      quantidade: { type: Sequelize.INTEGER, allowNull: false },
      preco_unitario: { type: Sequelize.DECIMAL(12, 2), allowNull: false },
    });

    await queryInterface.addConstraint('itens_pedido', {
      type: 'check',
      fields: ['quantidade'],
      where: { quantidade: { [Sequelize.Op.gt]: 0 } },
      name: 'itens_pedido_quantidade_positiva',
    });
    await queryInterface.addConstraint('itens_pedido', {
      type: 'check',
      fields: ['preco_unitario'],
      where: { preco_unitario: { [Sequelize.Op.gt]: 0 } },
      name: 'itens_pedido_preco_positivo',
    });
    // o mesmo produto aparece uma vez por pedido; adicionar de novo soma a quantidade
    await queryInterface.addConstraint('itens_pedido', {
      type: 'unique',
      fields: ['pedido_id', 'produto_id'],
      name: 'itens_pedido_produto_unico',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('itens_pedido');
  },
};
