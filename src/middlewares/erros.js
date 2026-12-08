export function rotaNaoEncontrada(req, res) {
  return res.status(404).json({
    ok: false,
    erros: ['Rota não encontrada.'],
  });
}

export function tratarErros(erro, req, res, next) {
  if (res.headersSent) {
    return next(erro);
  }

  if (
    erro instanceof URIError &&
    (erro.status === 400 || erro.statusCode === 400)
  ) {
    return res.status(400).json({
      ok: false,
      erros: ['A URL contém uma codificação inválida.'],
    });
  }

  if (erro.type === 'entity.parse.failed') {
    return res.status(400).json({
      ok: false,
      erros: ['O corpo da requisição precisa ser um JSON válido.'],
    });
  }

  if (erro.type === 'entity.too.large') {
    return res.status(413).json({
      ok: false,
      erros: ['O corpo da requisição excede o limite de 1 MB.'],
    });
  }

  if (
    erro.type === 'charset.unsupported' ||
    erro.type === 'encoding.unsupported'
  ) {
    return res.status(415).json({
      ok: false,
      erros: ['Codificação da requisição não suportada.'],
    });
  }

  return res.status(500).json({
    ok: false,
    erros: ['Erro interno do servidor.'],
  });
}