import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

// Tabela intermediária do N:N pedidos ↔ cupons.
export const PedidoCupomModel = sequelize.define('PedidoCupom', {
  pedido_id: { type: DataTypes.BIGINT, primaryKey: true, allowNull: false },
  cupom_id: { type: DataTypes.BIGINT, primaryKey: true, allowNull: false },
  valor_desconto_aplicado: {
    type: DataTypes.DECIMAL(12, 2),
    allowNull: false,
    defaultValue: 0,
    get() {
      const valor = this.getDataValue('valor_desconto_aplicado');
      return valor === null || valor === undefined ? valor : Number(valor);
    },
  },
}, { tableName: 'pedidos_cupons', timestamps: false });
