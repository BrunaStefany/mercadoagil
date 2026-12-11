
'use strict';

function verificarAmbiente() {
  const ambiente = process.env.NODE_ENV;

  if (!['development', 'test'].includes(ambiente)) {
    throw new Error(
      `Seeder de demonstração bloqueado para o ambiente: ${ambiente || 'não definido'}`
    );
  }
}

const produtosDemo = [
  { nome: 'Mouse', categoria: 'eletronicos', vendedor: 'TechBahia', preco: 120.0 },
  { nome: 'Produto Eletrônico 2', categoria: 'eletronicos', vendedor: 'TechBahia', preco: 150.0 },
  { nome: 'Produto Eletrônico 3', categoria: 'eletronicos', vendedor: 'TechBahia', preco: 200.0 },
  { nome: 'Livro de JavaScript', categoria: 'livros', vendedor: 'Livraria Sol', preco: 80.0 },
  { nome: 'Livro 2', categoria: 'livros', vendedor: 'Livraria Sol', preco: 60.0 },
  { nome: 'Livro 3', categoria: 'livros', vendedor: 'Livraria Sol', preco: 70.0 },
  { nome: 'Alimento 1', categoria: 'alimentos', vendedor: 'Vendedor 3', preco: 25.0 },
  { nome: 'Alimento 2', categoria: 'alimentos', vendedor: 'Vendedor 3', preco: 35.0 },
];

module.exports = {
  async up(queryInterface) {
    verificarAmbiente();

    const categoriasEsperadas = ['eletronicos', 'livros', 'alimentos'];
    const vendedoresEsperados = ['TechBahia', 'Livraria Sol', 'Vendedor 3'];

    const [categorias] = await queryInterface.sequelize.query(
      'SELECT id, nome FROM categorias'
    );

    const [vendedores] = await queryInterface.sequelize.query(
      'SELECT id, nome_loja FROM vendedores'
    );

    const mapaCategorias = Object.fromEntries(
      categorias.map((categoria) => [categoria.nome, categoria.id])
    );

    const categoriasAusentes = categoriasEsperadas.filter(
      (nome) => mapaCategorias[nome] === undefined
    );

    if (categoriasAusentes.length > 0) {
      throw new Error(
        `Categorias obrigatórias não encontradas antes de rodar o seeder de produtos: ${categoriasAusentes.join(', ')}.`
      );
    }

    const mapaVendedores = Object.fromEntries(
      vendedores.map((vendedor) => [vendedor.nome_loja, vendedor.id])
    );

    const vendedoresAusentes = vendedoresEsperados.filter(
      (nomeLoja) => mapaVendedores[nomeLoja] === undefined
    );

    if (vendedoresAusentes.length > 0) {
      throw new Error(
        `Vendedores obrigatórios não encontrados antes de rodar o seeder de produtos: ${vendedoresAusentes.join(', ')}.`
      );
    }

    const produtosParaInserir = produtosDemo.map((produto) => ({
      nome: produto.nome,
      preco: produto.preco,
      estoque: 10,
      categoria_id: mapaCategorias[produto.categoria],
      vendedor_id: mapaVendedores[produto.vendedor],
    }));

    await queryInterface.bulkInsert('produtos', produtosParaInserir);
  },

  async down(queryInterface, Sequelize) {
    verificarAmbiente();

    await queryInterface.sequelize.transaction(async (transaction) => {
      const [produtos] = await queryInterface.sequelize.query(
        `SELECT p.id, p.nome, p.vendedor_id
         FROM produtos p
         INNER JOIN vendedores v ON v.id = p.vendedor_id
         WHERE
           (v.cnpj = '11111111000111' AND p.nome IN
             ('Mouse', 'Produto Eletrônico 2', 'Produto Eletrônico 3'))
           OR
           (v.cnpj = '22222222000122' AND p.nome IN
             ('Livro de JavaScript', 'Livro 2', 'Livro 3'))
           OR
           (v.cnpj = '33333333000133' AND p.nome IN
             ('Alimento 1', 'Alimento 2'))`,
        { transaction }
      );

      const identificadores = produtos.map(
        (produto) => `${produto.vendedor_id}:${produto.nome}`
      );

      if (new Set(identificadores).size !== identificadores.length) {
        throw new Error('Rollback interrompido: produtos duplicados.');
      }

      if (produtos.length > 0) {
        await queryInterface.bulkDelete(
          'produtos',
          {
            id: {
              [Sequelize.Op.in]: produtos.map((produto) => produto.id),
            },
          },
          { transaction }
        );
      }
    });
  },
};
