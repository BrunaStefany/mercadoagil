# Allen: Cupons (admin) · Issue #16 · Ordem de integração 14

Prazo: 08/12/2026 (meta interna 12/12/2026). Dependências: JWT (#18, PR #34 ainda aberto), model e migration de cupons (já em `main`).

## O que foi feito

| Arquivo | Papel |
| --- | --- |
| `src/repositories/cuponsRepository.js` | Lê e grava `cupons` com `CupomModel` (Sequelize). Traduz erros do banco para `validacao`, `nao_encontrado` e `conflito` |
| `src/schemas/cupons.js` | Schema do corpo do POST (reaproveita o `cupomSchema`) e do parâmetro `:id` |
| `src/controllers/cupons.js` | Valida a entrada e chama o repositório. Não tem regra de negócio |
| `src/routes/cupons.js` | Router com `exigirAutenticado` (401) e `exigirAdmin` (403) antes de qualquer rota. Documentação Swagger (`@openapi`) de cada rota |
| `src/app.js` | Monta `/api/cupons` antes do legado |
| `src/routes/legado.js` | Cupons saíram do CRUD genérico (agora só admin) |
| `src/tests/cupons-admin.test.js` | Testes de aceite contra o PostgreSQL em memória (PGlite), com migrations e seeders reais |
| `src/tests/marketplace.test.js` | Removido o `PUT cupons/1` anônimo, que passa a ser bloqueado |

## Rotas

| Método | Rota | Quem pode | Sucesso | Erros |
| --- | --- | --- | --- | --- |
| GET | `/api/cupons` (filtro `busca`) | admin | 200 | 401, 403 |
| GET | `/api/cupons/:id` | admin | 200 | 400 (id inválido), 401, 403, 404 |
| POST | `/api/cupons` | admin | 201 | 400 (validação), 401, 403, 409 (código repetido) |
| DELETE | `/api/cupons/:id` | admin | 200 | 400, 401, 403, 404, 409 (cupom já usado em pedido) |
| PUT | `/api/cupons/:id` | — | — | 405 (fora desta entrega) |

## Regras de validação

- `tipo`: `percentual`, `fixo` ou `frete`.
- `validade`: precisa ser uma data futura, conferida no cadastro.
- `valor`: não negativo; percentual até 100.
- Código salvo em maiúsculas.

## Decisões

- **Cupom usado não é apagado.** `pedidos_cupons` tem `ON DELETE RESTRICT`. O Postgres devolve o código `23001`, que o repositório traduz para `409`.
- **Repositório carregado sob demanda.** Importar o banco ao carregar `app.js` quebraria Swagger, legado e testes que sobem o app sem banco.

## Pendências

- **JWT (#18):** o login ainda não está em `main`. O middleware espera que `req.usuario = { id, papel }` seja preenchido pelo token. Quando o PR #34 for mesclado, o token entra no lugar do header `X-Papel` (que só existe no arquivo de teste).
- **Limites numéricos:** a validação de tamanho de código (50) e valor (9.999.999.999,99) está no PR #44. Enquanto ele não entra, valores acima do limite caem no erro de banco e viram `400`, sem chegar a `500`.
- **Integração com pedidos:** a busca do cupom para aplicar em pedido fica para alinhar com o Alexsandro (issue #16, passo 4).

## Como testar

```bash
npm install
npm test
```

`npm test` roda todos os arquivos de teste. Os testes de cupom não precisam de PostgreSQL instalado nem de `.env`.
