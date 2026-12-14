import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const ItemPedidoModel = sequelize.define('ItemPedido', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  pedido_id: { type: DataTypes.BIGINT, allowNull: false },
  produto_id: { type: DataTypes.BIGINT, allowNull: false },
  quantidade: {
    type: DataTypes.INTEGER,
    allowNull: false,
    validate: { min: 1 },
  },
  // Preço da compra: copiado do produto quando o item entra no pedido.
  preco_unitario: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    get() {
      const valor = this.getDataValue('preco_unitario');
      return valor === null || valor === undefined ? valor : Number(valor);
    },
  },
}, { tableName: 'itens_pedido', timestamps: false });
