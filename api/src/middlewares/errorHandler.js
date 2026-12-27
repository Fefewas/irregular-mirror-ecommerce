module.exports = (err, req, res, next) => {
  const status = err.status || 500;
  const code = err.code || "INTERNAL_SERVER_ERROR";
  const message = err.message || "Error interno del servidor";

  console.error(err);

  res.status(status).json({ success: false, error: { code, message, status } });
};
