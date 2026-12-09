const bcrypt = require('bcryptjs');

function verificarAmbiente() {
  const ambiente = process.env.NODE_ENV;

  if (!['development', 'test'].includes(ambiente)) {
    throw new Error(
      `Seeder de demonstração bloqueado para o ambiente: ${ambiente || 'não definido'}`
    );
  }
}

const usuariosDemo = [
  { email: 'admin@mercadoagil.com', papel: 'admin' },
  { email: 'ana.souza@email.com', papel: 'cliente' },
  { email: 'bruno.lima@email.com', papel: 'cliente' },
  { email: 'carla.dias@email.com', papel: 'cliente' },
  { email: 'vendedor1@mercadoagil.com', papel: 'vendedor' },
  { email: 'vendedor2@mercadoagil.com', papel: 'vendedor' },
  { email: 'vendedor3@mercadoagil.com', papel: 'vendedor' },
];

const clientesDemo = [
  { email: 'ana.souza@email.com', nome: 'Ana Souza', cpf: '12345678909', regiao: 'Nordeste' },
  { email: 'bruno.lima@email.com', nome: 'Bruno Lima', cpf: '98765432100', regiao: 'Sudeste' },
  { email: 'carla.dias@email.com', nome: 'Carla Dias', cpf: '11122233396', regiao: 'Sul' },
];

module.exports = {
  async up(queryInterface) {
    verificarAmbiente();

    const senha = process.env.SEED_PASSWORD;

    if (!senha || !senha.trim()) {
      throw new Error('A variável SEED_PASSWORD precisa estar configurada no arquivo .env.');
    }

    const senhaHash = bcrypt.hashSync(senha, 10);

    await queryInterface.sequelize.transaction(async (transaction) => {
      await queryInterface.bulkInsert(
        'usuarios',
        usuariosDemo.map((usuario) => ({
          email: usuario.email,
          senha_hash: senhaHash,
          papel: usuario.papel,
          criado_em: new Date(),
        })),
        { transaction }
      );

      const emailsClientes = clientesDemo.map((cliente) => cliente.email);

      const [usuarios] = await queryInterface.sequelize.query(
        'SELECT id, email FROM usuarios WHERE email IN (:emails)',
        {
          replacements: { emails: emailsClientes },
          transaction,
        }
      );

      const [regioes] = await queryInterface.sequelize.query(
        'SELECT id, nome FROM regioes WHERE nome IN (:nomes)',
        {
          replacements: { nomes: ['Nordeste', 'Sudeste', 'Sul'] },
          transaction,
        }
      );

      const clientesParaInserir = clientesDemo.map((cliente) => {
        const usuario = usuarios.find((item) => item.email === cliente.email);
        const regiao = regioes.find((item) => item.nome === cliente.regiao);

        if (!usuario) {
          throw new Error(`Usuário não encontrado: ${cliente.email}`);
        }

        if (!regiao) {
          throw new Error(`Região não encontrada: ${cliente.regiao}`);
        }

        return {
          usuario_id: usuario.id,
          nome: cliente.nome,
          cpf: cliente.cpf,
          regiao_entrega_id: regiao.id,
        };
      });

      await queryInterface.bulkInsert(
        'clientes',
        clientesParaInserir,
        { transaction }
      );
    });
  },

  async down(queryInterface) {
    verificarAmbiente();

    await queryInterface.bulkDelete('clientes', {
      cpf: clientesDemo.map((cliente) => cliente.cpf),
    });

    await queryInterface.bulkDelete('usuarios', {
      email: usuariosDemo.map((usuario) => usuario.email),
    });
  },
};
