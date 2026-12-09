import { criarCupomSchema, idCupomSchema } from '../schemas/cupons.js';

// Controlador: recebe a requisição, valida a entrada e pede ao Marketplace.
// Não tem regra de negócio aqui (o menu/rota só lê e mostra, como no README).

const erroValidacao = (res, erros) => res.status(400).json({ ok: false, erros });

export function criarControladorCupons(marketplace) {
  return {
    listar(req, res) {
      const busca = Array.isArray(req.query.busca) ? req.query.busca[0] : req.query.busca;
      const resultado = marketplace.listarCupons(busca);
      return res.status(200).json(resultado);
    },

    obter(req, res) {
      const id = idCupomSchema.safeParse(req.params.id);
      if (!id.success) return erroValidacao(res, [id.error.issues[0].message]);

      const resultado = marketplace.buscarCupom(id.data);
      return res.status(resultado.ok ? 200 : 404).json(resultado);
    },

    criar(req, res) {
      // valida antes de chamar o Marketplace: a mensagem fica padronizada
      const entrada = criarCupomSchema.safeParse(req.body ?? {});
      if (!entrada.success) {
        return erroValidacao(
          res,
          entrada.error.issues.map(({ path, message }) =>
            path.length ? `${path.join('.')}: ${message}` : message
          )
        );
      }

      const resultado = marketplace.cadastrarCupom(req.body ?? {});
      return res.status(resultado.ok ? 201 : 400).json(resultado);
    },

    excluir(req, res) {
      const id = idCupomSchema.safeParse(req.params.id);
      if (!id.success) return erroValidacao(res, [id.error.issues[0].message]);

      const resultado = marketplace.excluirCupom(id.data);
      return res.status(resultado.ok ? 200 : 404).json(resultado);
    },
  };
}
