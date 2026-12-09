'use strict';

function verificarAmbiente() {
  const ambiente = process.env.NODE_ENV;

  if (!['development', 'test'].includes(ambiente)) {
    throw new Error(
      `Seeder de demonstração bloqueado para o ambiente: ${ambiente || 'não definido'}`
    );
  }
}

const regioesDemo = [
  'Norte',
  'Nordeste',
  'Centro-Oeste',
  'Sudeste',
  'Sul',
];

module.exports = {
  async up(queryInterface) {
    verificarAmbiente();

    await queryInterface.bulkInsert(
      'regioes',
      [
        { nome: 'Norte', frete_base: 35.00 },
        { nome: 'Nordeste', frete_base: 25.00 },
        { nome: 'Centro-Oeste', frete_base: 30.00 },
        { nome: 'Sudeste', frete_base: 20.00 },
        { nome: 'Sul', frete_base: 22.00 },
      ]
    );
  },

  async down(queryInterface) {
    verificarAmbiente();

    await queryInterface.bulkDelete('regioes', {
      nome: regioesDemo,
    });
  },
};
