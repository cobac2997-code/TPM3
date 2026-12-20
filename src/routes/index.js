const express = require("express");
const authRoutes = require("./authRoutes");
const biomeRoutes = require("./biomeRoutes");
const specimenRoutes = require("./specimenRoutes");
const { sendSuccess } = require("../utils/response");

const router = express.Router();

router.get("/health", (req, res) => {
  sendSuccess(res, { uptime: process.uptime() }, "TerraPulse API aktif");
});

router.use("/auth", authRoutes);
router.use("/biomes", biomeRoutes);
router.use("/specimens", specimenRoutes);

module.exports = router;
