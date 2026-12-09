
import express from 'express';

import { Marketplace } from './services/Marketplace.js';
import { criarRotasLegado } from './routes/legado.js';
import { criarRotasPedidos } from './routes/pedidosRoutes.js';
import rotasAutenticacao from './routes/authRoutes.js';
import { registrarLog } from './middlewares/log.js';
import {
  rotaNaoEncontrada,
  tratarErros,
} from './middlewares/erros.js';

export function criarApp(
  marketplace = new Marketplace({ carregarDadosIniciais: true })
) {
  const app = express();

  app.disable('x-powered-by');
  app.use(registrarLog);
  app.use(express.json({ limit: '1mb' }));

  app.get('/', (req, res) => {
    return res.json({
      nome: 'MercadoÁgil 2.0',
    });
  });

  // Rotas com banco (PostgreSQL) e JWT. Ficam antes das legadas.
  app.use('/api/auth', rotasAutenticacao); // #18 (integração provisória até a #21)
  app.use('/api/pedidos', criarRotasPedidos()); // #15 e #20

  app.use('/api', criarRotasLegado(marketplace));

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);

  return app;
}
