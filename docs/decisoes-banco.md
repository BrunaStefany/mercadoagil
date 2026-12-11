# Decisões de banco de dados

## Escolha: PostgreSQL (relacional)

O MercadoÁgil é um sistema cujos dados se relacionam o tempo todo: um pedido
pertence a um cliente, contém vários itens, e cada item aponta para um produto
com saldo em estoque. Esse desenho, descrito no DER, é naturalmente relacional.
O PostgreSQL atende bem esse cenário por três motivos:

- **Integridade referencial:** chaves estrangeiras impedem itens de pedido
  órfãos ou produtos inexistentes.
- **Transações (ACID):** a confirmação do pedido e a baixa do estoque acontecem
  na mesma transação, evitando venda de produto sem saldo.
- **Consultas e relatórios:** JOINs e agregações (`SUM`, `GROUP BY`) respondem
  direto a perguntas como "vendas por produto no mês".

## Alternativas consideradas

| Critério | PostgreSQL (relacional) | NoSQL de documentos (ex.: MongoDB) | Busca semântica (ex.: embeddings / busca vetorial) |
|---|---|---|---|
| Modelo | Tabelas com relações | Documentos JSON flexíveis | Vetores que representam significado |
| Integridade e transações | Forte, nativa | Mais limitada entre documentos | Não é objetivo da ferramenta |
| Relatórios e JOINs | Excelentes | Difíceis entre coleções | Não se aplica |
| Ponto forte | Dados estruturados e consistentes | Esquema variável, leitura rápida de um documento inteiro | Encontrar itens por similaridade de sentido |

**NoSQL de documentos** faria sentido para dados sem esquema fixo, como o
catálogo com atributos muito diferentes por categoria, ou o histórico de
eventos de navegação. Para pedidos e estoque, porém, perderíamos integridade e
consultas entre entidades.

**Busca semântica** faria sentido numa busca de produtos em que o cliente
digita "algo para churrasco" e o sistema sugere carvão, carnes e temperos mesmo
sem a palavra exata. Ela complementa o banco principal, mas não o substitui:
não garante consistência nem serve para registrar pedidos.

## Conclusão

Adotamos o PostgreSQL como banco principal. As outras duas alternativas ficam
como evolução possível e **não foram implementadas** neste projeto.