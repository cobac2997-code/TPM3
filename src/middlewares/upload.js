const multer = require("multer");
const { upload } = require("../config/multer");
const { maxUploadSizeBytes } = require("../config/app.config");
const { ApiError } = require("../utils/response");

const uploadSingle = upload.single("image");

const uploadSpecimenImage = (req, res, next) => {
  uploadSingle(req, res, (err) => {
    if (!err) return next();

    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        const maxMb = (maxUploadSizeBytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "");
        return next(
          new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", {
            image: `Ukuran gambar maksimal ${maxMb} MB.`,
          })
        );
      }
      if (err.code === "LIMIT_UNEXPECTED_FILE") {
        return next(
          new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", {
            image: "Field upload harus bernama 'image' dan maksimal 1 file.",
          })
        );
      }
      return next(
        new ApiError(400, "Upload gambar gagal.", {
          image: err.message,
        })
      );
    }

    return next(err);
  });
};

module.exports = { uploadSpecimenImage };
