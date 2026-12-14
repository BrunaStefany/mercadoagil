import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';
import { STATUS_PEDIDO } from '../config/regras.js';

// O driver pg devolve DECIMAL como texto ('193.00'); o getter entrega número.
const dinheiro = (campo) => ({
  type: DataTypes.DECIMAL(12, 2),
  allowNull: false,
  defaultValue: 0,
  get() {
    const valor = this.getDataValue(campo);
    return valor === null || valor === undefined ? valor : Number(valor);
  },
});

export const PedidoModel = sequelize.define('Pedido', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  cliente_id: { type: DataTypes.BIGINT, allowNull: false },
  status: {
    type: DataTypes.STRING(20),
    allowNull: false,
    defaultValue: 'aberto',
    validate: { isIn: [STATUS_PEDIDO] },
  },
  subtotal: dinheiro('subtotal'),
  descontos: dinheiro('descontos'),
  frete: dinheiro('frete'),
  total: dinheiro('total'),
  criado_em: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
  atualizado_em: { type: DataTypes.DATE, allowNull: false, defaultValue: DataTypes.NOW },
}, { tableName: 'pedidos', timestamps: false });
