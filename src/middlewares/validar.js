function formatarErrosZod(error) {
  return error.issues.map(({ path, message }) =>
    path.length ? `${path.join('.')}: ${message}` : message
  );
}

export function validar({ body, params, query } = {}) {
  return (req, res, next) => {
    const erros = [];

    if (params) {
      const resultadoParams = params.safeParse(req.params);
      if (!resultadoParams.success) {
        erros.push(...formatarErrosZod(resultadoParams.error));
      } else {
        req.params = resultadoParams.data;
      }
    }

    if (query) {
      const resultadoQuery = query.safeParse(req.query);
      if (!resultadoQuery.success) {
        erros.push(...formatarErrosZod(resultadoQuery.error));
      } else {
        req.queryValidada = resultadoQuery.data;
      }
    }

    if (body) {
      const resultadoBody = body.safeParse(req.body ?? {});
      if (!resultadoBody.success) {
        erros.push(...formatarErrosZod(resultadoBody.error));
      } else {
        req.body = resultadoBody.data;
      }
    }

    if (erros.length > 0) {
      return res.status(400).json({ ok: false, erros });
    }

    return next();
  };
}
