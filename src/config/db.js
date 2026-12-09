import { Sequelize } from 'sequelize';
import 'dotenv/config';

const isProduction = process.env.NODE_ENV === 'production';

// Em produção, DATABASE_URL é obrigatória (falha logo ao subir).
// Fora dela, usa o mesmo endereço do .env.example: assim a API e os testes que
// não tocam no banco sobem sem .env. A conexão só acontece na primeira consulta.
const URL_LOCAL_PADRAO = 'postgres://postgres:postgres@127.0.0.1:5544/postgres';
const urlBanco = process.env.DATABASE_URL || (isProduction ? undefined : URL_LOCAL_PADRAO);
if (!urlBanco) throw new Error('Configure DATABASE_URL para iniciar em produção.');

export const sequelize = new Sequelize(urlBanco, {
  dialect: 'postgres',
  logging: false,
  ...(isProduction
    ? {
        dialectOptions: {
          ssl: { require: true, rejectUnauthorized: false },
        },
      }
    : {
        pool: { max: 1, min: 0, idle: 10000 },
        dialectOptions: { ssl: false },
      }),
});
