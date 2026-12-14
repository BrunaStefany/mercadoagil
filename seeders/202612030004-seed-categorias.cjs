
'use strict';

function verificarAmbiente() {
  const ambiente = process.env.NODE_ENV;

  if (!['development', 'test'].includes(ambiente)) {
    throw new Error(
      `Seeder de demonstração bloqueado para o ambiente: ${ambiente || 'não definido'}`
    );
  }
}

const categoriasDemo = [
  'eletronicos',
  'livros',
  'alimentos',
  'vestuario',
  'casa',
];

module.exports = {
  async up(queryInterface) {
    if (process.env.NODE_ENV !== 'production') verificarAmbiente();

    await queryInterface.bulkInsert('categorias', [
      { nome: 'eletronicos', aliquota: 12.0, comissao: 8.0 },
      { nome: 'livros', aliquota: 0.0, comissao: 15.0 },
      { nome: 'alimentos', aliquota: 5.0, comissao: 10.0 },
      { nome: 'vestuario', aliquota: 8.0, comissao: 12.0 },
      { nome: 'casa', aliquota: 10.0, comissao: 10.0 },
    ]);
  },

  async down(queryInterface, Sequelize) {
    verificarAmbiente();

    await queryInterface.bulkDelete('categorias', {
      nome: {
        [Sequelize.Op.in]: categoriasDemo,
      },
    });
  },
};
