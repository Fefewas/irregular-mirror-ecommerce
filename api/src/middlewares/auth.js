const jwt = require("jsonwebtoken");
const env = require("../config/env");
module.exports = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader)
    return res
      .status(401)
      .json({ succes: false, message: "Token no proporcionado" });

  const token = authHeader.replace("Bearer ", "");

  try {
    const payload = jwt.verify(token, env.jwt.secret);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message: "Token invalido.",
    });
  }
};
