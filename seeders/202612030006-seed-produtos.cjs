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

    const mapaCategorias = Object.fromEntries(categorias.map((c) => [c.nome, c.id]));
    const categoriasAusentes = categoriasEsperadas.filter((nome) => !mapaCategorias[nome]);

    if (categoriasAusentes.length > 0) {
      throw new Error(
        `Categorias obrigatórias não encontradas antes de rodar o seeder de produtos: ${categoriasAusentes.join(', ')}.`
      );
    }

    const mapaVendedores = Object.fromEntries(vendedores.map((v) => [v.nome_loja, v.id]));
    const vendedoresAusentes = vendedoresEsperados.filter((nomeLoja) => !mapaVendedores[nomeLoja]);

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

    await queryInterface.bulkInsert(
      'produtos',
      [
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
      ],
      { ignoreDuplicates: true }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('produtos', null, {});
  },
};