import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const CategoriaModel = sequelize.define(
  'Categoria',
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    nome: {
      type: DataTypes.STRING(50),
      allowNull: false,
      unique: true,
    },
    aliquota: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,

    },
    comissao: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: false,

    },
  },
  {
    tableName: 'categorias',
    timestamps: false,
    underscored: true,
  }
);
