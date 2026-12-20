const express = require("express");
const controller = require("../controllers/authController");
const { authenticate } = require("../middlewares/authMiddleware");
const { authRateLimiter } = require("../middlewares/rateLimiter");
const { validateRegister, validateLogin } = require("../middlewares/validator");

const router = express.Router();

router.post("/register", authRateLimiter, validateRegister, controller.register);
router.post("/login", authRateLimiter, validateLogin, controller.login);
router.get("/me", authenticate, controller.me);

module.exports = router;
