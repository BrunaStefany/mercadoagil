
import express from 'express';

import { Marketplace } from './services/Marketplace.js';
import { criarRotasLegado } from './routes/legado.js';
import { criarRotasCupons } from './routes/cupons.js';
import { registrarLog } from './middlewares/log.js';
import { configurarSwagger } from './swagger/index.js';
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

  /**
   * @openapi
   * /:
   *   get:
   *     tags: [API]
   *     summary: Identifica a API
   *     security: []
   *     responses:
   *       200:
   *         description: API disponível
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 nome:
   *                   type: string
   *                   example: MercadoÁgil 2.0
   */
  app.get('/', (req, res) => {
    return res.json({
      nome: 'MercadoÁgil 2.0',
    });
  });

  configurarSwagger(app);

  // cupons antes do legado: /api/cupons é exclusivo do admin
  app.use('/api/cupons', criarRotasCupons());
  app.use('/api', criarRotasLegado(marketplace));

  app.use(rotaNaoEncontrada);
  app.use(tratarErros);

  return app;
}
