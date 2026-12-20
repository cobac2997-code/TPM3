const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const prisma = require("../utils/prismaClient");
const { jwtSecret, jwtExpiresIn } = require("../config/app.config");
const { sendWelcomeEmail } = require("../config/mailer");
const { ApiError, sendSuccess, sendCreated } = require("../utils/response");

const SALT_ROUNDS = 10;

const sanitizeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  createdAt: user.createdAt,
});

const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.validated;

    const existing = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existing) {
      throw new ApiError(409, "Email sudah terdaftar.", { email: "Email sudah digunakan." });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await prisma.user.create({
      data: {
        name: name ?? null,
        email,
        password: hashedPassword,
      },
    });

    const emailResult = await sendWelcomeEmail({ to: user.email, name: user.name });

    sendCreated(
      res,
      {
        user: sanitizeUser(user),
        welcomeEmailSent: emailResult.sent,
      },
      "Registrasi berhasil"
    );
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.validated;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw new ApiError(401, "Email atau password salah.");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new ApiError(401, "Email atau password salah.");
    }

    const token = jwt.sign({ sub: user.id, email: user.email }, jwtSecret, {
      expiresIn: jwtExpiresIn,
    });

    sendSuccess(
      res,
      {
        token,
        user: sanitizeUser(user),
      },
      "Login berhasil"
    );
  } catch (error) {
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    sendSuccess(res, { user: req.user }, "Profil pengguna berhasil diambil");
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, me };
