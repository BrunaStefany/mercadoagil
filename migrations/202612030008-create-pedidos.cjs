// Pedidos (DER: clientes 1 ── N pedidos).
// Os valores começam em 0 enquanto o pedido está aberto e são gravados
// na confirmação, congelando o que o cliente pagou.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('pedidos', {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true, allowNull: false },
      cliente_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        references: { model: 'clientes', key: 'id' },
        onUpdate: 'CASCADE',
        // cliente com pedidos não pode ser apagado: preserva o histórico de vendas
        onDelete: 'RESTRICT',
      },
      status: { type: Sequelize.STRING(20), allowNull: false, defaultValue: 'aberto' },
      subtotal: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      descontos: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      frete: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      total: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
      criado_em: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
      atualizado_em: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') },
    });

    // Regras também no banco, para nenhum dado inválido entrar por fora da API.
    await queryInterface.addConstraint('pedidos', {
      type: 'check',
      fields: ['status'],
      where: { status: ['aberto', 'confirmado', 'cancelado'] },
      name: 'pedidos_status_valido',
    });
    await queryInterface.addConstraint('pedidos', {
      type: 'check',
      fields: ['total'],
      where: { total: { [Sequelize.Op.gte]: 0 } },
      name: 'pedidos_total_nao_negativo',
    });

    await queryInterface.addIndex('pedidos', ['cliente_id'], { name: 'pedidos_cliente_id_idx' });
    await queryInterface.addIndex('pedidos', ['status'], { name: 'pedidos_status_idx' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('pedidos');
  },
};
