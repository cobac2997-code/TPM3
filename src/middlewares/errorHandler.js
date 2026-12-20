const { Prisma } = require("@prisma/client");
const { ApiError } = require("../utils/response");
const { removeFileIfExists } = require("../config/multer");

const notFoundHandler = (req, res, next) => {
  next(new ApiError(404, `Route ${req.method} ${req.originalUrl} tidak ditemukan.`));
};

// Menerjemahkan error Prisma / body parser / error umum menjadi { status, message, errors }.
const normalizeError = (err) => {
  if (err instanceof ApiError) {
    return { status: err.statusCode, message: err.message, errors: err.errors };
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case "P2002":
        return {
          status: 409,
          message: "Data duplikat: nilai unik tersebut sudah digunakan.",
          errors: { fields: err.meta?.target },
        };
      case "P2003":
        return {
          status: 409,
          message: "Operasi ditolak: data masih terhubung dengan data relasi lain.",
        };
      case "P2025":
        return { status: 404, message: "Data tidak ditemukan." };
      default:
        return { status: 400, message: `Kesalahan database (${err.code}).` };
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return { status: 400, message: "Format data tidak sesuai dengan skema database." };
  }

  if (err instanceof Prisma.PrismaClientInitializationError) {
    return { status: 503, message: "Database tidak dapat dihubungi. Pastikan MySQL berjalan." };
  }

  // JSON rusak dari express.json() dan error 4xx lain dari middleware.
  if (err.type === "entity.parse.failed") {
    return { status: 400, message: "Body request bukan JSON yang valid." };
  }
  if (Number.isInteger(err.status) && err.status >= 400 && err.status < 500) {
    return { status: err.status, message: err.message };
  }

  return { status: 500, message: "Terjadi kesalahan pada server." };
};

// eslint-disable-next-line no-unused-vars
const errorHandler = async (err, req, res, next) => {
  // Bersihkan file baru yang sempat diunggah jika request gagal di middleware atau controller.
  if (req.file?.path) {
    await removeFileIfExists(req.file.path);
  }

  const { status, message, errors } = normalizeError(err);

  if (status >= 500) console.error(err);

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
};

module.exports = { notFoundHandler, errorHandler };
