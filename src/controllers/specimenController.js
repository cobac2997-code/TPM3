const prisma = require("../utils/prismaClient");
const {
  toPublicUploadPath,
  resolveUploadFilePath,
  removeFileIfExists,
} = require("../config/multer");
const { ApiError, sendSuccess, sendCreated, sendNoContent } = require("../utils/response");

const withRelations = {
  biome: { select: { id: true, name: true } },
  user: { select: { id: true, name: true, email: true } },
};

// Pastikan biomeId yang dikirim benar-benar ada sebelum create/update.
const assertBiomeExists = async (biomeId) => {
  if (biomeId === undefined) return;
  const biome = await prisma.biome.findUnique({ where: { id: biomeId }, select: { id: true } });
  if (!biome) {
    throw new ApiError(400, "Validasi gagal. Periksa kembali input Anda.", {
      biomeId: `Bioma dengan ID ${biomeId} tidak ditemukan.`,
    });
  }
};

const getAllSpecimens = async (req, res, next) => {
  try {
    const { search, biomeId, status } = req.query;
    const keyword = typeof search === "string" ? search.trim() : "";

    const specimens = await prisma.specimen.findMany({
      where: {
        ...(biomeId !== undefined && { biomeId: Number(biomeId) }),
        ...(status !== undefined && { status }),
        ...(keyword && {
          OR: [
            { name: { contains: keyword } },
            { curatorEmail: { contains: keyword } },
            { biome: { name: { contains: keyword } } },
          ],
        }),
      },
      include: withRelations,
      orderBy: { id: "asc" },
    });

    sendSuccess(res, specimens, "Daftar spesimen berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const getSpecimenById = async (req, res, next) => {
  try {
    const specimen = await prisma.specimen.findUnique({
      where: { id: req.params.id },
      include: withRelations,
    });
    if (!specimen) throw new ApiError(404, `Spesimen dengan ID ${req.params.id} tidak ditemukan.`);
    sendSuccess(res, specimen, "Detail spesimen berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const createSpecimen = async (req, res, next) => {
  try {
    await assertBiomeExists(req.validated.biomeId);

    const imagePath = req.file ? toPublicUploadPath(req.file.filename) : null;
    const specimen = await prisma.specimen.create({
      data: {
        ...req.validated,
        userId: req.user.id,
        imagePath,
      },
      include: withRelations,
    });

    sendCreated(res, specimen, "Spesimen berhasil ditambahkan");
  } catch (error) {
    await removeFileIfExists(req.file?.path);
    next(error);
  }
};

const updateSpecimen = async (req, res, next) => {
  try {
    const existing = await prisma.specimen.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      throw new ApiError(404, `Spesimen dengan ID ${req.params.id} tidak ditemukan.`);
    }

    if (existing.userId !== req.user.id) {
      throw new ApiError(403, "Akses ditolak: Anda hanya dapat mengubah spesimen milik Anda sendiri.");
    }

    await assertBiomeExists(req.validated.biomeId);

    const updateData = { ...req.validated };
    if (req.file) {
      updateData.imagePath = toPublicUploadPath(req.file.filename);
    }

    const specimen = await prisma.specimen.update({
      where: { id: req.params.id },
      data: updateData,
      include: withRelations,
    });

    if (req.file && existing.imagePath) {
      await removeFileIfExists(resolveUploadFilePath(existing.imagePath));
    }

    sendSuccess(res, specimen, "Spesimen berhasil diperbarui");
  } catch (error) {
    await removeFileIfExists(req.file?.path);
    next(error);
  }
};

const deleteSpecimen = async (req, res, next) => {
  try {
    const existing = await prisma.specimen.findUnique({
      where: { id: req.params.id },
    });
    if (!existing) {
      throw new ApiError(404, `Spesimen dengan ID ${req.params.id} tidak ditemukan.`);
    }

    if (existing.userId !== req.user.id) {
      throw new ApiError(403, "Akses ditolak: Anda hanya dapat menghapus spesimen milik Anda sendiri.");
    }

    await prisma.specimen.delete({ where: { id: req.params.id } });

    if (existing.imagePath) {
      await removeFileIfExists(resolveUploadFilePath(existing.imagePath));
    }

    sendNoContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSpecimens,
  getSpecimenById,
  createSpecimen,
  updateSpecimen,
  deleteSpecimen,
};
