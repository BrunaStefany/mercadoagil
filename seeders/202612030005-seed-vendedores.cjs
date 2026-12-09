
'use strict';

function verificarAmbiente() {
  const ambiente = process.env.NODE_ENV;

  if (!['development', 'test'].includes(ambiente)) {
    throw new Error(
      `Seeder de demonstração bloqueado para o ambiente: ${ambiente || 'não definido'}`
    );
  }
}

const vendedoresDemo = [
  {
    email: 'vendedor1@mercadoagil.com',
    nome_loja: 'TechBahia',
    cnpj: '11111111000111',
  },
  {
    email: 'vendedor2@mercadoagil.com',
    nome_loja: 'Livraria Sol',
    cnpj: '22222222000122',
  },
  {
    email: 'vendedor3@mercadoagil.com',
    nome_loja: 'Vendedor 3',
    cnpj: '33333333000133',
  },
];

module.exports = {
  async up(queryInterface) {
    verificarAmbiente();

    const emails = vendedoresDemo.map((vendedor) => vendedor.email);

    const [usuarios] = await queryInterface.sequelize.query(
      "SELECT id, email FROM usuarios WHERE papel = 'vendedor' AND email IN (:emails)",
      { replacements: { emails } }
    );

    const vendedoresParaInserir = vendedoresDemo.map((vendedor) => {
      const usuario = usuarios.find((item) => item.email === vendedor.email);

      if (!usuario) {
        throw new Error(`Usuário vendedor não encontrado: ${vendedor.email}`);
      }

      return {
        usuario_id: usuario.id,
        nome_loja: vendedor.nome_loja,
        cnpj: vendedor.cnpj,
      };
    });

    await queryInterface.bulkInsert('vendedores', vendedoresParaInserir);
  },

  async down(queryInterface, Sequelize) {
    verificarAmbiente();

    await queryInterface.bulkDelete('vendedores', {
      cnpj: {
        [Sequelize.Op.in]: vendedoresDemo.map((vendedor) => vendedor.cnpj),
      },
    });
  },
};
