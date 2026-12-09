# Allen: Cupons (admin) · Issue #16 · Ordem de integração 14

Prazo: 08/12/2026. Dependências: JWT (#18), e os arquivos de model, migration e seed (Patrick e Alexsandro).

## O que foi feito

| Arquivo | Papel |
| --- | --- |
| `src/schemas/cupons.js` | Schema do corpo do POST (reaproveita o `cupomSchema`: tipo permitido e validade futura) e do parâmetro `:id` |
| `src/controllers/cupons.js` | Listar, buscar, criar e excluir. Só chama o `Marketplace`, sem regra de negócio |
| `src/routes/cupons.js` | Router com `exigirAutenticado` (401) e `exigirAdmin` (403) antes de qualquer rota |
| `src/app.js` | Monta `/api/cupons` antes do legado |
| `src/routes/legado.js` | Cupons saíram do CRUD genérico (agora só admin) |
| `src/tests/cupons-admin.test.js` | Cenários do critério de aceite |
| `src/tests/marketplace.test.js` | Removido o `PUT cupons/1` anônimo, que passa a ser bloqueado |

## Rotas

| Método | Rota | Quem pode | Sucesso | Erros |
| --- | --- | --- | --- | --- |
| GET | `/api/cupons` | admin | 200 | 401, 403 |
| GET | `/api/cupons/:id` | admin | 200 | 400 (id inválido), 404 |
| POST | `/api/cupons` | admin | 201 | 400 (validação, código repetido), 401, 403 |
| DELETE | `/api/cupons/:id` | admin | 200 | 400, 404, 401, 403 |
| PUT | `/api/cupons/:id` | — | — | 405 (fora desta entrega) |

## Regras de validação

- `tipo`: `percentual`, `fixo` ou `frete`.
- `validade`: precisa ser uma data futura, conferida no cadastro.
- `valor`: não negativo; percentual até 100.

## Pendências (não entram nesta entrega)

- **JWT (#18):** hoje o login ainda não existe. O middleware espera que `req.usuario = { id, papel }` seja preenchido pelo token. Enquanto isso, as rotas respondem 401 para qualquer visitante.
- **Cupom em uso:** o DELETE ainda apaga cupom mesmo se ele estiver em pedido aberto. A regra de bloqueio (e o vínculo histórico com `ON DELETE RESTRICT`) fica para a integração com pedidos, a ser alinhada com o Alexsandro (até 11/12).

## Como testar

```bash
npm test
```

Os testes simulam o login com o header `X-Papel` (só no arquivo de teste). Quando o JWT entrar, esse header sai.
