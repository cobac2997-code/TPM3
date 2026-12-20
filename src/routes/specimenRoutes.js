const express = require("express");
const controller = require("../controllers/specimenController");
const { authenticate } = require("../middlewares/authMiddleware");
const { uploadSpecimenImage } = require("../middlewares/upload");
const {
  validateId,
  validateSpecimenQuery,
  validateSpecimenCreate,
  validateSpecimenPatch,
} = require("../middlewares/validator");

const router = express.Router();

router.use(authenticate);

router.get("/", validateSpecimenQuery, controller.getAllSpecimens);
router.get("/:id", validateId, controller.getSpecimenById);
router.post("/", uploadSpecimenImage, validateSpecimenCreate, controller.createSpecimen);
router.put("/:id", validateId, uploadSpecimenImage, validateSpecimenCreate, controller.updateSpecimen);
router.patch("/:id", validateId, uploadSpecimenImage, validateSpecimenPatch, controller.updateSpecimen);
router.delete("/:id", validateId, controller.deleteSpecimen);

module.exports = router;
