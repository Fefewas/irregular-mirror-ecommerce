module.exports = (schema) => {
  return (req, res, next) => {
    const { err, value } = schema.validate(req.body, {
      abortEarly: false,
      stripUnknown: true,
    });
    if (err) {
      return res.status(400).json({
        success: false,
        message: "Datos invalidos.",
        errors: error.details.map((detail) => ({
          field: detail.path.join("."),
          message: detail.message,
        })),
      });
    }
    req.body = value;
    next();
  };
};
