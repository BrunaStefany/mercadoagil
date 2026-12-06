export function registrarLog(req, res, next) {
  const rota = req.path;

  res.once('finish', () => {
    console.info(`${req.method} ${rota} - ${res.statusCode}`);
  });

  return next();
}