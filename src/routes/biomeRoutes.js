const express = require("express");
const controller = require("../controllers/biomeController");
const { authenticate } = require("../middlewares/authMiddleware");
const {
  validateId,
  validateBiomeCreate,
  validateBiomePatch,
} = require("../middlewares/validator");

const router = express.Router();

router.get("/", controller.getAllBiomes);
router.get("/:id", validateId, controller.getBiomeById);
router.post("/", authenticate, validateBiomeCreate, controller.createBiome);
router.put("/:id", authenticate, validateId, validateBiomeCreate, controller.updateBiome);
router.patch("/:id", authenticate, validateId, validateBiomePatch, controller.updateBiome);
router.delete("/:id", authenticate, validateId, controller.deleteBiome);

module.exports = router;
