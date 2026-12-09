'use strict';

module.exports = {
  async up(queryInterface) {
    const [vendedoresUsuarios] = await queryInterface.sequelize.query(
      "SELECT id, email FROM usuarios WHERE papel = 'vendedor' ORDER BY id ASC;"
    );

    const vendedor1 = vendedoresUsuarios.find(
      (usuario) => usuario.email === 'vendedor1@mercadoagil.com'
    );

    const vendedor2 = vendedoresUsuarios.find(
      (usuario) => usuario.email === 'vendedor2@mercadoagil.com'
    );

    const vendedor3 = vendedoresUsuarios.find(
      (usuario) => usuario.email === 'vendedor3@mercadoagil.com'
    );

    if (!vendedor1 || !vendedor2 || !vendedor3) {
      throw new Error(
        'Os três usuários vendedores obrigatórios precisam estar cadastrados.'
      );
    }

    await queryInterface.bulkInsert('vendedores', [
      {
        usuario_id: vendedor1.id,
        nome_loja: 'TechBahia',
        cnpj: '11111111000111',
      },
      {
        usuario_id: vendedor2.id,
        nome_loja: 'Livraria Sol',
        cnpj: '22222222000122',
      },
      {
        usuario_id: vendedor3.id,
        nome_loja: 'Vendedor 3',
        cnpj: '33333333000133',
      },
    ]);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('vendedores', {
      cnpj: {
        [Sequelize.Op.in]: [
          '11111111000111',
          '22222222000122',
          '33333333000133',
        ],
      },
    });
  },
};
