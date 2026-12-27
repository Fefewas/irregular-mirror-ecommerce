const jwt = require("jsonwebtoken");
const env = require("../config/env");
class AuthService {
  async login(username, password) {
    if (username !== env.admin.username || password !== env.admin.password) {
      throw new Error("Usuario o contraseña incorrectos.");
    }

    const token = jwt.sign(
      {
        username,
        role: "admin",
      },

      env.jwt.secret,

      {
        expiresIn: env.jwt.expireTime,
      },
    );

    return {
      token,

      expiresIn: env.jwt.expireTime,
    };
  }
}

module.exports = new AuthService();
