const jwt = require("jsonwebtoken");
const prisma = require("../utils/prismaClient");
const { jwtSecret } = require("../config/app.config");
const { ApiError } = require("../utils/response");

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new ApiError(
        401,
        "Token autentikasi tidak ditemukan. Sertakan header Authorization: Bearer <token>."
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new ApiError(
        401,
        "Token autentikasi tidak ditemukan. Sertakan header Authorization: Bearer <token>."
      );
    }

    let payload;
    try {
      payload = jwt.verify(token, jwtSecret);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        throw new ApiError(401, "Token telah kedaluwarsa. Silakan login kembali.");
      }
      throw new ApiError(401, "Token autentikasi tidak valid.");
    }

    const userId = Number(payload.sub);
    if (!Number.isInteger(userId) || userId < 1) {
      throw new ApiError(401, "Token autentikasi tidak valid.");
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true },
    });

    if (!user) {
      throw new ApiError(401, "Pengguna pemilik token tidak ditemukan.");
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { authenticate };
