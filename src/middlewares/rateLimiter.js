const { rateLimit } = require("express-rate-limit");
const { authRateLimitWindowMs, authRateLimitMax } = require("../config/app.config");

const authRateLimiter = rateLimit({
  windowMs: authRateLimitWindowMs,
  max: authRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({
      success: false,
      message: "Terlalu banyak percobaan autentikasi. Silakan coba lagi beberapa saat lagi.",
    });
  },
});

module.exports = { authRateLimiter };
