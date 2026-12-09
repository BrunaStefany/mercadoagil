import { Sequelize } from 'sequelize';
import 'dotenv/config';
import databaseConfig from '../../config/database.cjs';

const ambiente = process.env.NODE_ENV || 'development';
const config = databaseConfig[ambiente];

if (!config) {
  throw new Error(`Configuração de banco não encontrada para: ${ambiente}`);
}

const { use_env_variable, ...opcoesConexao } = config;

export const sequelize = new Sequelize(
  process.env[use_env_variable],
  opcoesConexao
);
