const prisma = require("../utils/prismaClient");
const { ApiError, sendSuccess, sendCreated, sendNoContent } = require("../utils/response");

const getAllBiomes = async (req, res, next) => {
  try {
    const biomes = await prisma.biome.findMany({
      orderBy: { id: "asc" },
      include: { _count: { select: { specimens: true } } },
    });
    sendSuccess(res, biomes, "Daftar bioma berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const getBiomeById = async (req, res, next) => {
  try {
    const biome = await prisma.biome.findUnique({
      where: { id: req.params.id },
      include: { specimens: { orderBy: { id: "asc" } } },
    });
    if (!biome) throw new ApiError(404, `Bioma dengan ID ${req.params.id} tidak ditemukan.`);
    sendSuccess(res, biome, "Detail bioma berhasil diambil");
  } catch (error) {
    next(error);
  }
};

const createBiome = async (req, res, next) => {
  try {
    const biome = await prisma.biome.create({ data: req.validated });
    sendCreated(res, biome, "Bioma berhasil ditambahkan");
  } catch (error) {
    next(error);
  }
};

const updateBiome = async (req, res, next) => {
  try {
    const biome = await prisma.biome.update({
      where: { id: req.params.id },
      data: req.validated,
    });
    sendSuccess(res, biome, "Bioma berhasil diperbarui");
  } catch (error) {
    next(error);
  }
};

const deleteBiome = async (req, res, next) => {
  try {
    await prisma.biome.delete({ where: { id: req.params.id } });
    sendNoContent(res);
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllBiomes, getBiomeById, createBiome, updateBiome, deleteBiome };
