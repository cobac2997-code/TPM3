const fs = require("fs");
const fsp = require("fs/promises");
const path = require("path");
const multer = require("multer");
const { maxUploadSizeBytes } = require("./app.config");
const { ApiError } = require("../utils/response");

const uploadsDir = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(uploadsDir, { recursive: true });
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : ".png";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `specimen-${uniqueSuffix}${safeExt}`);
  },
});

const fileFilter = (req, file, cb) => {
  const mime = (file.mimetype || "").toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", {
        image: "Format file harus berupa gambar (JPG, JPEG, PNG, WEBP, atau GIF).",
      })
    );
  }

  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: maxUploadSizeBytes },
});

const toPublicUploadPath = (filename) => `/uploads/${filename}`;

const resolveUploadFilePath = (imagePath) => {
  if (!imagePath) return null;
  return path.join(uploadsDir, path.basename(imagePath));
};

const removeFileIfExists = async (filePath) => {
  if (!filePath) return;
  try {
    await fsp.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.warn(`Gagal menghapus file ${filePath}: ${error.message}`);
    }
  }
};

module.exports = {
  upload,
  uploadsDir,
  toPublicUploadPath,
  resolveUploadFilePath,
  removeFileIfExists,
};
