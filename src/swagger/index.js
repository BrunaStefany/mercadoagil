
import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';
import { fileURLToPath } from 'node:url';

const pastaRotas = fileURLToPath(
  new URL('../routes/', import.meta.url)
).replaceAll('\\', '/');

const arquivoApp = fileURLToPath(
  new URL('../app.js', import.meta.url)
).replaceAll('\\', '/');

export const documentoSwagger = swaggerJsdoc({
  failOnErrors: true,
  definition: {
    openapi: '3.0.3',
    info: {
      title: 'MercadoÁgil 2.0',
      version: '2.0.0',
      description: 'API REST do marketplace MercadoÁgil.',
    },
    servers: [{ url: '/' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: [`${pastaRotas}*.js`, arquivoApp],
});

export function configurarSwagger(app) {
  app.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(documentoSwagger, {
      customSiteTitle: 'MercadoÁgil 2.0 | API',
      swaggerOptions: {
        persistAuthorization: false,
      },
    })
  );
}
