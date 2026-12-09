'use strict';

module.exports = {
  async up(queryInterface) {
    const categoriasEsperadas = ['eletronicos', 'livros', 'alimentos'];
    const vendedoresEsperados = ['TechBahia', 'Livraria Sol', 'Vendedor 3'];

    const [categorias] = await queryInterface.sequelize.query(
      "SELECT id, nome FROM categorias WHERE nome IN ('eletronicos', 'livros', 'alimentos') ORDER BY id ASC;"
    );
    const [vendedores] = await queryInterface.sequelize.query(
      "SELECT id, nome_loja FROM vendedores WHERE nome_loja IN ('TechBahia', 'Livraria Sol', 'Vendedor 3') ORDER BY id ASC;"
    );

    const mapaCategorias = Object.fromEntries(
      categorias.map((c) => [c.nome, c.id])
    );
    const categoriasAusentes = categoriasEsperadas.filter(
      (nome) => !mapaCategorias[nome]
    );

    if (categoriasAusentes.length > 0) {
      throw new Error(
        `Categorias obrigatórias não encontradas antes de rodar o seeder de produtos: ${categoriasAusentes.join(', ')}.`
      );
    }

    const mapaVendedores = Object.fromEntries(
      vendedores.map((v) => [v.nome_loja, v.id])
    );
    const vendedoresAusentes = vendedoresEsperados.filter(
      (nomeLoja) => !mapaVendedores[nomeLoja]
    );

    if (vendedoresAusentes.length > 0) {
      throw new Error(
        `Vendedores obrigatórios não encontrados antes de rodar o seeder de produtos: ${vendedoresAusentes.join(', ')}.`
      );
    }

    const eletronicos = mapaCategorias.eletronicos;
    const livros = mapaCategorias.livros;
    const alimentos = mapaCategorias.alimentos;

    const techBahia = mapaVendedores.TechBahia;
    const livrariaSol = mapaVendedores['Livraria Sol'];
    const vendedor3 = mapaVendedores['Vendedor 3'];

    await queryInterface.bulkInsert('produtos', [
      {
        nome: 'Mouse',
        preco: 120.0,
        estoque: 10,
        categoria_id: eletronicos,
        vendedor_id: techBahia,
      },
      {
        nome: 'Produto Eletrônico 2',
        preco: 150.0,
        estoque: 10,
        categoria_id: eletronicos,
        vendedor_id: techBahia,
      },
      {
        nome: 'Produto Eletrônico 3',
        preco: 200.0,
        estoque: 10,
        categoria_id: eletronicos,
        vendedor_id: techBahia,
      },
      {
        nome: 'Livro de JavaScript',
        preco: 80.0,
        estoque: 10,
        categoria_id: livros,
        vendedor_id: livrariaSol,
      },
      {
        nome: 'Livro 2',
        preco: 60.0,
        estoque: 10,
        categoria_id: livros,
        vendedor_id: livrariaSol,
      },
      {
        nome: 'Livro 3',
        preco: 70.0,
        estoque: 10,
        categoria_id: livros,
        vendedor_id: livrariaSol,
      },
      {
        nome: 'Alimento 1',
        preco: 25.0,
        estoque: 10,
        categoria_id: alimentos,
        vendedor_id: vendedor3,
      },
      {
        nome: 'Alimento 2',
        preco: 35.0,
        estoque: 10,
        categoria_id: alimentos,
        vendedor_id: vendedor3,
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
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
