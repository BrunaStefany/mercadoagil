// Rotas de pedidos (issues #15 e #20). Todas exigem JWT (middleware autenticar, #18).
//
//   GET  /api/pedidos                 cliente: os próprios | admin: todos (?status=, ?clienteId=)
//   POST /api/pedidos                 cliente: cria pedido aberto
//   GET  /api/pedidos/:id             dono ou admin
//   POST /api/pedidos/:id/cupons      dono, pedido aberto
//   POST /api/pedidos/:id/confirmar   dono: baixa no estoque (tudo ou nada) e grava os valores
//   POST /api/pedidos/:id/cancelar    dono: devolve o estoque se estava confirmado
//
// Os blocos @openapi abaixo são lidos pelo swagger-jsdoc (issue #22) e não
// executam nada: a documentação fica junto da rota que ela descreve.
import { Router } from 'express';
import { autenticar } from '../middlewares/autenticar.js';
import { autorizar } from '../middlewares/autorizar.js';
import { validar } from '../middlewares/validar.js';
import * as controlador from '../controllers/pedidosController.js';
import { aplicarCupomSchema, criarPedidoSchema, idPedidoSchema } from '../schemas/pedidoSchema.js';

function metodoNaoPermitido(req, res) {
  return res.status(405).json({ erros: ['Método não permitido para esta rota de pedidos.'] });
}

/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *   examples:
 *     PedidoCriado:
 *       summary: 'Pedido aberto, sem cupons'
 *       value:
 *         ok: true
 *         dados:
 *           id: 1
 *           clienteId: 1
 *           status: aberto
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons: []
 *           subtotal: 200
 *           descontos: 0
 *           frete: 28
 *           total: 228
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:00:00.000Z'
 *           atualizadoEm: '2026-12-13T13:00:00.000Z'
 *     PedidoComPrimeiroCupom:
 *       summary: 'Pedido aberto após BEMVINDO10'
 *       value:
 *         ok: true
 *         dados:
 *           id: 1
 *           clienteId: 1
 *           status: aberto
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons:
 *             - { codigo: BEMVINDO10, tipo: percentual, valorDescontoAplicado: 20 }
 *           subtotal: 200
 *           descontos: 20
 *           frete: 28
 *           total: 208
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:00:00.000Z'
 *           atualizadoEm: '2026-12-13T13:00:10.000Z'
 *     PedidoComDoisCupons:
 *       summary: 'Pedido aberto após PDA15'
 *       value:
 *         ok: true
 *         dados:
 *           id: 1
 *           clienteId: 1
 *           status: aberto
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons:
 *             - { codigo: BEMVINDO10, tipo: percentual, valorDescontoAplicado: 20 }
 *             - { codigo: PDA15, tipo: fixo, valorDescontoAplicado: 15 }
 *           subtotal: 200
 *           descontos: 35
 *           frete: 28
 *           total: 193
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:00:00.000Z'
 *           atualizadoEm: '2026-12-13T13:00:20.000Z'
 *     PedidoConfirmado:
 *       summary: 'Pedido de aceite confirmado'
 *       value:
 *         ok: true
 *         dados:
 *           id: 1
 *           clienteId: 1
 *           status: confirmado
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons:
 *             - { codigo: BEMVINDO10, tipo: percentual, valorDescontoAplicado: 20 }
 *             - { codigo: PDA15, tipo: fixo, valorDescontoAplicado: 15 }
 *           subtotal: 200
 *           descontos: 35
 *           frete: 28
 *           total: 193
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:00:00.000Z'
 *           atualizadoEm: '2026-12-13T13:00:30.000Z'
 *     PedidoCanceladoAposConfirmacao:
 *       summary: 'Cancelado após confirmação, com devolução do estoque'
 *       value:
 *         ok: true
 *         dados:
 *           id: 1
 *           clienteId: 1
 *           status: cancelado
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons:
 *             - { codigo: BEMVINDO10, tipo: percentual, valorDescontoAplicado: 20 }
 *             - { codigo: PDA15, tipo: fixo, valorDescontoAplicado: 15 }
 *           subtotal: 200
 *           descontos: 35
 *           frete: 28
 *           total: 193
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:00:00.000Z'
 *           atualizadoEm: '2026-12-13T13:00:40.000Z'
 *           estoqueDevolvido: true
 *     PedidoCanceladoEmAberto:
 *       summary: 'Cancelado antes da confirmação, sem devolução do estoque'
 *       value:
 *         ok: true
 *         dados:
 *           id: 2
 *           clienteId: 1
 *           status: cancelado
 *           itens:
 *             - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *             - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *           cupons: []
 *           subtotal: 0
 *           descontos: 0
 *           frete: 0
 *           total: 0
 *           tributosAproximados: 14.4
 *           comissaoTotal: 21.6
 *           repasses:
 *             - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *             - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *           criadoEm: '2026-12-13T13:01:00.000Z'
 *           atualizadoEm: '2026-12-13T13:01:10.000Z'
 *           estoqueDevolvido: false
 *     PedidosListados:
 *       summary: 'Lista com um pedido confirmado'
 *       value:
 *         ok: true
 *         dados:
 *           - id: 1
 *             clienteId: 1
 *             status: confirmado
 *             itens:
 *               - { produtoId: 1, nome: Mouse, categoria: eletronicos, vendedorId: 1, quantidade: 1, precoUnitario: 120 }
 *               - { produtoId: 4, nome: 'Livro de JavaScript', categoria: livros, vendedorId: 2, quantidade: 1, precoUnitario: 80 }
 *             cupons:
 *               - { codigo: BEMVINDO10, tipo: percentual, valorDescontoAplicado: 20 }
 *               - { codigo: PDA15, tipo: fixo, valorDescontoAplicado: 15 }
 *             subtotal: 200
 *             descontos: 35
 *             frete: 28
 *             total: 193
 *             tributosAproximados: 14.4
 *             comissaoTotal: 21.6
 *             repasses:
 *               - { vendedorId: 1, valorBruto: 120, comissao: 9.6, valorRepasse: 110.4 }
 *               - { vendedorId: 2, valorBruto: 80, comissao: 12, valorRepasse: 68 }
 *             criadoEm: '2026-12-13T13:00:00.000Z'
 *             atualizadoEm: '2026-12-13T13:00:30.000Z'
 *   schemas:
 *     ItemPedidoEntrada:
 *       type: object
 *       required: [produtoId, quantidade]
 *       additionalProperties: false
 *       properties:
 *         produtoId: { type: integer, minimum: 1, example: 1 }
 *         quantidade: { type: integer, minimum: 1, example: 1 }
 *     ItemPedido:
 *       type: object
 *       properties:
 *         produtoId: { type: integer, example: 1 }
 *         nome: { type: string, example: Mouse }
 *         categoria: { type: string, example: eletronicos }
 *         vendedorId: { type: integer, example: 1 }
 *         quantidade: { type: integer, example: 1 }
 *         precoUnitario: { type: number, description: Preço do momento da compra, example: 120 }
 *     CupomDoPedido:
 *       type: object
 *       properties:
 *         codigo: { type: string, example: BEMVINDO10 }
 *         tipo: { type: string, enum: [percentual, fixo, frete] }
 *         valorDescontoAplicado: { type: number, nullable: true, example: 20 }
 *     Repasse:
 *       type: object
 *       properties:
 *         vendedorId: { type: integer, example: 1 }
 *         valorBruto: { type: number, example: 120 }
 *         comissao: { type: number, example: 9.6 }
 *         valorRepasse: { type: number, example: 110.4 }
 *     Pedido:
 *       type: object
 *       description: >
 *         Aberto: valores previstos, calculados na hora. Confirmado: valores gravados na confirmação.
 *         Cancelado: conserva os valores gravados, que são zero se não houve confirmação.
 *         O CPF do cliente nunca é retornado.
 *       properties:
 *         id: { type: integer, example: 1 }
 *         clienteId: { type: integer, example: 1 }
 *         status: { type: string, enum: [aberto, confirmado, cancelado] }
 *         itens: { type: array, items: { $ref: '#/components/schemas/ItemPedido' } }
 *         cupons: { type: array, items: { $ref: '#/components/schemas/CupomDoPedido' } }
 *         subtotal: { type: number, nullable: true }
 *         descontos: { type: number, nullable: true }
 *         frete: { type: number, nullable: true }
 *         total: { type: number, nullable: true }
 *         tributosAproximados: { type: number, description: 'Informativo: não soma no total' }
 *         comissaoTotal: { type: number }
 *         repasses: { type: array, items: { $ref: '#/components/schemas/Repasse' } }
 *         avisos: { type: array, items: { type: string }, description: Só aparece se os valores não puderem ser calculados }
 *         criadoEm: { type: string, format: date-time }
 *         atualizadoEm: { type: string, format: date-time }
 *     RespostaPedido:
 *       type: object
 *       properties:
 *         ok: { type: boolean, example: true }
 *         dados: { $ref: '#/components/schemas/Pedido' }
 *     Erro:
 *       type: object
 *       required: [erros]
 *       additionalProperties: false
 *       properties:
 *         erros: { type: array, items: { type: string } }
 *   responses:
 *     NaoAutenticado:
 *       description: Token ausente, inválido ou expirado
 *       content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 *     SemPermissao:
 *       description: Papel sem acesso ou pedido de outro cliente
 *       content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 *     NaoEncontrado:
 *       description: Pedido, produto ou cupom não encontrado
 *       content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 *     EntradaInvalida:
 *       description: Corpo ou parâmetro inválido
 *       content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 *     RegraVioladaPedido:
 *       description: Regra de negócio violada (status, cupom ou estoque)
 *       content: { application/json: { schema: { $ref: '#/components/schemas/Erro' } } }
 *   parameters:
 *     IdPedido:
 *       name: id
 *       in: path
 *       required: true
 *       schema: { type: integer, minimum: 1 }
 */
export function criarRotasPedidos() {
  const rotas = Router();
  const validarId = validar(idPedidoSchema, 'params');

  rotas.use(autenticar);

  /**
   * @openapi
   * /api/pedidos:
   *   get:
   *     tags: [Pedidos]
   *     summary: Lista pedidos
   *     description: Cliente vê só os próprios pedidos. Admin vê todos e pode filtrar por cliente.
   *     security: [{ bearerAuth: [] }]
   *     parameters:
   *       - { name: status, in: query, schema: { type: string, enum: [aberto, confirmado, cancelado] } }
   *       - { name: clienteId, in: query, description: Só para admin, schema: { type: integer, minimum: 1 } }
   *     responses:
   *       200:
   *         description: Lista de pedidos
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 ok: { type: boolean, example: true }
   *                 dados: { type: array, items: { $ref: '#/components/schemas/Pedido' } }
   *             examples:
   *               lista: { $ref: '#/components/examples/PedidosListados' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *   post:
   *     tags: [Pedidos]
   *     summary: Cria um pedido aberto
   *     description: >
   *       Só cliente. O dono vem do token e o preço de cada item vem do cadastro do
   *       produto (fica gravado como preço da compra). clienteId e preço não são aceitos no corpo.
   *     security: [{ bearerAuth: [] }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [itens]
   *             additionalProperties: false
   *             properties:
   *               itens:
   *                 type: array
   *                 minItems: 1
   *                 items: { $ref: '#/components/schemas/ItemPedidoEntrada' }
   *           example:
   *             itens: [{ produtoId: 1, quantidade: 1 }, { produtoId: 4, quantidade: 1 }]
   *     responses:
   *       201:
   *         description: Pedido criado
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/RespostaPedido' }
   *             examples:
   *               criado: { $ref: '#/components/examples/PedidoCriado' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *       404: { $ref: '#/components/responses/NaoEncontrado' }
   */
  rotas.get('/', autorizar('cliente', 'admin'), controlador.listar);
  rotas.post('/', autorizar('cliente'), validar(criarPedidoSchema), controlador.criar);

  /**
   * @openapi
   * /api/pedidos/{id}:
   *   get:
   *     tags: [Pedidos]
   *     summary: Consulta um pedido
   *     description: Dono do pedido ou admin.
   *     security: [{ bearerAuth: [] }]
   *     parameters: [{ $ref: '#/components/parameters/IdPedido' }]
   *     responses:
   *       200:
   *         description: Pedido
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/RespostaPedido' }
   *             examples:
   *               confirmado: { $ref: '#/components/examples/PedidoConfirmado' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *       404: { $ref: '#/components/responses/NaoEncontrado' }
   */
  rotas.get('/:id', autorizar('cliente', 'admin'), validarId, controlador.obter);

  /**
   * @openapi
   * /api/pedidos/{id}/cupons:
   *   post:
   *     tags: [Pedidos]
   *     summary: Aplica um cupom ao pedido aberto
   *     description: >
   *       Só o cliente dono. Confere existência, vencimento, valor mínimo,
   *       cumulatividade, repetição e o limite de dois cupons por pedido.
   *     security: [{ bearerAuth: [] }]
   *     parameters: [{ $ref: '#/components/parameters/IdPedido' }]
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required: [codigo]
   *             additionalProperties: false
   *             properties:
   *               codigo: { type: string }
   *           examples:
   *             primeiroCupom:
   *               summary: Aplicar BEMVINDO10
   *               value: { codigo: BEMVINDO10 }
   *             segundoCupom:
   *               summary: Aplicar PDA15 após BEMVINDO10
   *               value: { codigo: PDA15 }
   *     responses:
   *       200:
   *         description: Pedido aberto com o cupom aplicado
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/RespostaPedido' }
   *             examples:
   *               primeiroCupom: { $ref: '#/components/examples/PedidoComPrimeiroCupom' }
   *               segundoCupom: { $ref: '#/components/examples/PedidoComDoisCupons' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *       404: { $ref: '#/components/responses/NaoEncontrado' }
   *       409: { $ref: '#/components/responses/RegraVioladaPedido' }
   */
  rotas.post('/:id/cupons', autorizar('cliente'), validarId, validar(aplicarCupomSchema), controlador.aplicarCupom);

  /**
   * @openapi
   * /api/pedidos/{id}/confirmar:
   *   post:
   *     tags: [Pedidos]
   *     summary: Confirma o pedido
   *     description: >
   *       Só o cliente dono e só pedido aberto. Revalida os cupons, confere o estoque
   *       de TODOS os itens e, se faltar qualquer um, lista todas as faltas e não altera
   *       nada. Com sucesso, dá baixa no estoque e grava subtotal, descontos, frete e total.
   *     security: [{ bearerAuth: [] }]
   *     parameters: [{ $ref: '#/components/parameters/IdPedido' }]
   *     responses:
   *       200:
   *         description: Pedido confirmado
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/RespostaPedido' }
   *             examples:
   *               confirmado: { $ref: '#/components/examples/PedidoConfirmado' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *       404: { $ref: '#/components/responses/NaoEncontrado' }
   *       409:
   *         description: 'Estoque insuficiente, cupom inválido ou pedido que não está aberto'
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Erro' }
   *             example:
   *               erros: ['Estoque insuficiente: Livro de JavaScript (pedido 50, disponível 10)']
   */
  rotas.post('/:id/confirmar', autorizar('cliente'), validarId, controlador.confirmar);

  /**
   * @openapi
   * /api/pedidos/{id}/cancelar:
   *   post:
   *     tags: [Pedidos]
   *     summary: Cancela o pedido
   *     description: >
   *       Só o cliente dono. Pedido confirmado devolve os itens ao estoque;
   *       pedido aberto apenas muda de status. Pedido já cancelado é recusado (409).
   *     security: [{ bearerAuth: [] }]
   *     parameters: [{ $ref: '#/components/parameters/IdPedido' }]
   *     responses:
   *       200:
   *         description: Pedido cancelado
   *         content:
   *           application/json:
   *             schema:
   *               type: object
   *               properties:
   *                 ok: { type: boolean, example: true }
   *                 dados:
   *                   allOf:
   *                     - $ref: '#/components/schemas/Pedido'
   *                     - type: object
   *                       properties:
   *                         estoqueDevolvido: { type: boolean }
   *             examples:
   *               aposConfirmacao: { $ref: '#/components/examples/PedidoCanceladoAposConfirmacao' }
   *               emAberto: { $ref: '#/components/examples/PedidoCanceladoEmAberto' }
   *       400: { $ref: '#/components/responses/EntradaInvalida' }
   *       401: { $ref: '#/components/responses/NaoAutenticado' }
   *       403: { $ref: '#/components/responses/SemPermissao' }
   *       404: { $ref: '#/components/responses/NaoEncontrado' }
   *       409: { $ref: '#/components/responses/RegraVioladaPedido' }
   */
  rotas.post('/:id/cancelar', autorizar('cliente'), validarId, controlador.cancelar);

  rotas.use(metodoNaoPermitido);
  return rotas;
}
