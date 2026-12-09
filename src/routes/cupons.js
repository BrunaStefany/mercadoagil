import { Router } from 'express';
import { criarControladorCupons } from '../controllers/cupons.js';

// Middlewares de autorização.
// O JWT (issue #18) ainda não está integrado: quando estiver, o middleware de
// login deve preencher req.usuario = { id, papel }. Até lá, sem req.usuario
// a rota responde 401.
export function exigirAutenticado(req, res, next) {
  if (!req.usuario) {
    return res.status(401).json({ ok: false, erros: ['Autenticação necessária.'] });
  }
  return next();
}

// Só admin passa. Cliente autenticado recebe 403.
export function exigirAdmin(req, res, next) {
  if (req.usuario?.papel !== 'admin') {
    return res.status(403).json({ ok: false, erros: ['Acesso restrito ao administrador.'] });
  }
  return next();
}

export function criarRotasCupons(controlador) {
  const router = Router();

  // toda a rota de cupom passa pelos dois middlewares, na ordem: 401 → 403
  router.use(exigirAutenticado, exigirAdmin);

  router.get('/', controlador.listar);
  router.get('/:id', controlador.obter);
  router.post('/', controlador.criar);
  router.delete('/:id', controlador.excluir);

  // PUT e outros métodos não fazem parte desta entrega
  router.use((req, res) =>
    res.status(405).json({ ok: false, erros: ['Método não permitido para este recurso.'] })
  );

  return router;
}
