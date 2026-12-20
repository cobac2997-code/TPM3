require("dotenv").config();

const parseOrigins = (value) =>
  (value || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

const corsOrigins = parseOrigins(process.env.CORS_ORIGINS);

const jwtSecret = process.env.JWT_SECRET || "terrapulse-dev-secret-change-in-production";
if (!process.env.JWT_SECRET) {
  if (process.env.NODE_ENV === "production") {
    throw new Error("JWT_SECRET wajib diisi pada environment production.");
  }
  console.warn("Peringatan: JWT_SECRET belum diset di .env, menggunakan secret development.");
}

module.exports = {
  port: Number(process.env.PORT) || 3000,
  // Kosong = izinkan semua origin (mode development).
  corsOrigins,
  specimenStatuses: ["Optimal", "Needs Mist", "Critical"],
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  authRateLimitWindowMs: Number(process.env.AUTH_RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  authRateLimitMax: Number(process.env.AUTH_RATE_LIMIT_MAX) || 20,
  maxUploadSizeBytes: Number(process.env.MAX_UPLOAD_SIZE_BYTES) || 2 * 1024 * 1024,
  mail: {
    host: process.env.MAIL_HOST || "sandbox.smtp.mailtrap.io",
    port: Number(process.env.MAIL_PORT) || 2525,
    user: process.env.MAIL_USER || "",
    pass: process.env.MAIL_PASS || "",
    from: process.env.MAIL_FROM || "TerraPulse Lab <no-reply@terrapulse.lab>",
  },
};
