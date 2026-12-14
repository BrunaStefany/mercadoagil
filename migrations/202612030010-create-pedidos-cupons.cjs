// Vínculo N:N entre pedidos e cupons (DER: tabela intermediária pedidos_cupons).
//
// PK composta (pedido_id, cupom_id): o mesmo cupom não entra duas vezes no pedido.
// valor_desconto_aplicado é gravado na confirmação: quanto aquele cupom descontou.
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('pedidos_cupons', {
      pedido_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        primaryKey: true,
        references: { model: 'pedidos', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      cupom_id: {
        type: Sequelize.BIGINT,
        allowNull: false,
        primaryKey: true,
        references: { model: 'cupons', key: 'id' },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT', // cupom já usado não pode ser apagado (histórico do desconto)
      },
      valor_desconto_aplicado: { type: Sequelize.DECIMAL(12, 2), allowNull: false, defaultValue: 0 },
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('pedidos_cupons');
  },
};
