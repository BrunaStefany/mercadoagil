'use strict';

module.exports = {
  async up(queryInterface) {
    const [vendedoresUsuarios] = await queryInterface.sequelize.query(
      "SELECT id, email FROM usuarios WHERE papel = 'vendedor' ORDER BY id ASC;"
    );

    if (vendedoresUsuarios.length < 3) {
      throw new Error(
        'É necessário cadastrar pelo menos 3 usuários com papel vendedor antes de executar este seeder.'
      );
    }

    await queryInterface.bulkInsert(
      'vendedores',
      [
        {
          usuario_id: vendedoresUsuarios[0].id,
          nome_loja: 'TechBahia',
          cnpj: '11111111000111',
        },
        {
          usuario_id: vendedoresUsuarios[1].id,
          nome_loja: 'Livraria Sol',
          cnpj: '22222222000122',
        },
        {
          usuario_id: vendedoresUsuarios[2].id,
          nome_loja: 'Vendedor 3',
          cnpj: '33333333000133',
        },
      ],
      { ignoreDuplicates: true }
    );
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('vendedores', null, {});
  },
};