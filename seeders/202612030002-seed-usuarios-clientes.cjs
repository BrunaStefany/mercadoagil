const bcrypt = require('bcryptjs');

module.exports = {
  async up(queryInterface) {
    const senha = process.env.SEED_PASSWORD;
    const demonstracao = ['development', 'test'].includes(process.env.NODE_ENV);

    if (!senha || senha.length < 8 || Buffer.byteLength(senha) > 72) {
      throw new Error('Configure uma SEED_PASSWORD valida no ambiente.');
    }

    const usuarios = [
      { email: 'admin@mercadoagil.com', papel: 'admin' },
      { email: 'ana.souza@email.com', papel: 'cliente' },
      { email: 'bruno.lima@email.com', papel: 'cliente' },
      { email: 'carla.dias@email.com', papel: 'cliente' },
      { email: 'vendedor1@mercadoagil.com', papel: 'vendedor' },
      { email: 'vendedor2@mercadoagil.com', papel: 'vendedor' },
      { email: 'vendedor3@mercadoagil.com', papel: 'vendedor' },
    ].filter((usuario) => demonstracao || usuario.papel === 'admin');

    const clientes = [
      {
        email: 'ana.souza@email.com',
        nome: 'Ana Souza',
        cpf: '12345678909',
        regiao: 'Nordeste',
      },
      {
        email: 'bruno.lima@email.com',
        nome: 'Bruno Lima',
        cpf: '98765432100',
        regiao: 'Sudeste',
      },
      {
        email: 'carla.dias@email.com',
        nome: 'Carla Dias',
        cpf: '11122233396',
        regiao: 'Sul',
      },
    ];

    await queryInterface.sequelize.transaction(async (transacao) => {
      const registros = await Promise.all(
        usuarios.map(async (usuario) => ({
          ...usuario,
          senha_hash: await bcrypt.hash(senha, 10),
          criado_em: new Date(),
        }))
      );

      await queryInterface.bulkInsert('usuarios', registros, {
        transaction: transacao,
      });

      if (!demonstracao) return;

      const [usuariosCadastrados] = await queryInterface.sequelize.query(
        "SELECT id, email FROM usuarios WHERE papel = 'cliente'",
        { transaction: transacao }
      );

      const [regioes] = await queryInterface.sequelize.query(
        'SELECT id, nome FROM regioes',
        { transaction: transacao }
      );

      const registrosClientes = clientes.map((cliente) => {
        const usuario = usuariosCadastrados.find(
          (item) => item.email === cliente.email
        );

        const regiao = regioes.find(
          (item) => item.nome === cliente.regiao
        );

        if (!usuario || !regiao) {
          throw new Error(`Vinculo invalido para ${cliente.nome}.`);
        }

        return {
          usuario_id: usuario.id,
          nome: cliente.nome,
          cpf: cliente.cpf,
          regiao_entrega_id: regiao.id,
        };
      });

      await queryInterface.bulkInsert('clientes', registrosClientes, {
        transaction: transacao,
      });
    });
  },

  async down(queryInterface) {
    const demonstracao = ['development', 'test'].includes(process.env.NODE_ENV);

    const emails = ['admin@mercadoagil.com'];

    if (demonstracao) {
      emails.push(
        'ana.souza@email.com',
        'bruno.lima@email.com',
        'carla.dias@email.com',
        'vendedor1@mercadoagil.com',
        'vendedor2@mercadoagil.com',
        'vendedor3@mercadoagil.com'
      );
    }

    await queryInterface.sequelize.transaction(async (transacao) => {
      const [usuarios] = await queryInterface.sequelize.query(
        'SELECT id FROM usuarios WHERE email IN (:emails)',
        {
          replacements: { emails },
          transaction: transacao,
        }
      );

      const ids = usuarios.map((usuario) => usuario.id);

      if (!ids.length) return;

      if (demonstracao) {
        await queryInterface.bulkDelete('clientes', {
          usuario_id: ids,
          cpf: ['12345678909', '98765432100', '11122233396'],
        }, { transaction: transacao });
      }

      await queryInterface.bulkDelete('usuarios', {
        id: ids,
      }, { transaction: transacao });
    });
  },
};