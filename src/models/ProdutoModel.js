import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const ProdutoModel = sequelize.define(
  'Produto',
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(150),
      allowNull: false,
    },
    preco: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
    },
    estoque: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    categoria_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    vendedor_id: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
  },
  {
    tableName: 'produtos',
    timestamps: false,
    underscored: true,
  }
);
