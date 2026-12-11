import { Sequelize } from 'sequelize';
import 'dotenv/config';
import configuracoes from '../../config/database.cjs';

const ambiente = process.env.NODE_ENV || 'development';
const { use_env_variable, ...opcoes } =
  configuracoes[ambiente] ?? configuracoes.development;

export const sequelize = new Sequelize(
  process.env[use_env_variable],
  opcoes
);
