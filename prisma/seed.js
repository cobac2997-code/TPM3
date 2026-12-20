require("dotenv").config();
const bcrypt = require("bcrypt");
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const USERS = [
  { name: "Aria Botani", email: "aria.botani@terrapulse.lab" },
  { name: "Bima Orchid", email: "bima.orchid@terrapulse.lab" },
];

const BIOMES = [
  { name: "Cloud Forest", description: "Hutan awan: lembap tinggi, suhu sejuk." },
  { name: "Moss Vivarium", description: "Vivarium lumut: teduh dan stabil." },
  { name: "Aquatic Paludarium", description: "Paludarium: separuh air, separuh darat." },
  { name: "Desert Arid", description: "Gurun kering: kelembapan rendah, suhu hangat." },
  { name: "Alpine Rock", description: "Batuan alpin: dingin, drainase cepat." },
];

// [biome, ownerIndex, name, humidity, temperature, curatorEmail, status, notes]
const SPECIMENS = [
  ["Cloud Forest", 0, "Nepenthes Rajah #04", 88, 19.5, "aria.botani@terrapulse.lab", "Optimal", "Sphagnum moss hidup + perlite 3:1"],
  ["Cloud Forest", 0, "Nepenthes Lowii #02", 85, 18.0, "aria.botani@terrapulse.lab", "Optimal", "Cahaya tinggi, aliran udara lembut"],
  ["Cloud Forest", 1, "Dracula Vampira", 90, 17.5, "bima.orchid@terrapulse.lab", "Needs Mist", "Pot gantung, kabut 3x sehari"],
  ["Cloud Forest", 1, "Masdevallia Veitchiana", 82, 16.0, "bima.orchid@terrapulse.lab", "Optimal", null],
  ["Cloud Forest", 0, "Rhododendron Jasminiflorum", 78, 20.5, "aria.botani@terrapulse.lab", "Critical", "Daun menguning, cek drainase"],
  ["Moss Vivarium", 0, "Jewel Orchid Macodes", 72, 23.0, "dimas.flora@terrapulse.lab", "Needs Mist", "Substrat pakis cacah + arang aktif"],
  ["Moss Vivarium", 0, "Ludisia Discolor", 75, 22.5, "dimas.flora@terrapulse.lab", "Optimal", null],
  ["Moss Vivarium", 1, "Fittonia Skeleton", 80, 24.0, "citra.moss@terrapulse.lab", "Optimal", "Terarium tertutup"],
  ["Moss Vivarium", 1, "Selaginella Kraussiana", 83, 21.5, "citra.moss@terrapulse.lab", "Optimal", null],
  ["Moss Vivarium", 0, "Pellionia Repens", 70, 23.5, "dimas.flora@terrapulse.lab", "Needs Mist", "Kelembapan turun saat siang"],
  ["Aquatic Paludarium", 0, "Bucephalandra Mini Coin", 94, 24.5, "rehan.aqua@terrapulse.lab", "Critical", "Sensor kabut perlu kalibrasi ulang"],
  ["Aquatic Paludarium", 0, "Anubias Nana Petite", 92, 25.0, "rehan.aqua@terrapulse.lab", "Optimal", "Menempel di akar driftwood"],
  ["Aquatic Paludarium", 1, "Cryptocoryne Wendtii", 90, 26.0, "rehan.aqua@terrapulse.lab", "Optimal", null],
  ["Aquatic Paludarium", 1, "Hydrocotyle Tripartita", 88, 24.0, "sari.hydro@terrapulse.lab", "Needs Mist", "Pertumbuhan menjalar cepat"],
  ["Aquatic Paludarium", 0, "Marsilea Hirsuta", 86, 25.5, "sari.hydro@terrapulse.lab", "Optimal", null],
  ["Desert Arid", 0, "Lithops Karasmontana", 24, 31.5, "nadia.arid@terrapulse.lab", "Optimal", "Pasir silika + pumice 80%"],
  ["Desert Arid", 0, "Haworthia Cooperi", 30, 28.0, "nadia.arid@terrapulse.lab", "Optimal", null],
  ["Desert Arid", 1, "Echinocactus Grusonii", 22, 33.0, "nadia.arid@terrapulse.lab", "Optimal", "Sinar matahari penuh"],
  ["Desert Arid", 1, "Conophytum Bilobum", 26, 29.5, "oka.succ@terrapulse.lab", "Needs Mist", "Fase dormansi, kurangi air"],
  ["Desert Arid", 1, "Euphorbia Obesa", 28, 30.0, "oka.succ@terrapulse.lab", "Critical", "Akar busuk, perlu repotting"],
  ["Alpine Rock", 0, "Edelweiss Leontopodium", 55, 12.0, "putra.alpine@terrapulse.lab", "Optimal", "Media kerikil kasar"],
  ["Alpine Rock", 1, "Sempervivum Arachnoideum", 48, 14.5, "putra.alpine@terrapulse.lab", "Optimal", null],
  ["Alpine Rock", 1, "Saxifraga Paniculata", 52, 13.0, "putra.alpine@terrapulse.lab", "Needs Mist", "Celah batu, drainase cepat"],
  ["Alpine Rock", 0, "Gentiana Verna", 60, 11.5, "putra.alpine@terrapulse.lab", "Optimal", "Suhu malam harus di bawah 10°C"],
];

const main = async () => {
  // Hapus anak dulu (Specimen), lalu induk (Biome & User), agar seeder bisa dijalankan berulang kali.
  await prisma.specimen.deleteMany();
  await prisma.biome.deleteMany();
  await prisma.user.deleteMany();

  // Reset auto-increment supaya ID selalu mulai dari 1 setiap seeding.
  await prisma.$executeRawUnsafe("ALTER TABLE specimens AUTO_INCREMENT = 1");
  await prisma.$executeRawUnsafe("ALTER TABLE biomes AUTO_INCREMENT = 1");
  await prisma.$executeRawUnsafe("ALTER TABLE users AUTO_INCREMENT = 1");

  const defaultPassword = await bcrypt.hash("terrapulse123", 10);
  const createdUsers = [];
  for (const user of USERS) {
    const created = await prisma.user.create({
      data: {
        name: user.name,
        email: user.email,
        password: defaultPassword,
      },
    });
    createdUsers.push(created);
  }

  const biomeIdByName = {};
  for (const biome of BIOMES) {
    const created = await prisma.biome.create({ data: biome });
    biomeIdByName[created.name] = created.id;
  }

  await prisma.specimen.createMany({
    data: SPECIMENS.map(([biomeName, ownerIndex, name, humidity, temperature, curatorEmail, status, notes]) => ({
      name,
      humidity,
      temperature,
      curatorEmail,
      status,
      notes,
      biomeId: biomeIdByName[biomeName],
      userId: createdUsers[ownerIndex].id,
    })),
  });

  const [userCount, biomeCount, specimenCount] = await Promise.all([
    prisma.user.count(),
    prisma.biome.count(),
    prisma.specimen.count(),
  ]);
  console.log(`Seed selesai: ${userCount} user, ${biomeCount} biome, ${specimenCount} specimen.`);
};

main()
  .catch((error) => {
    console.error("Seed gagal:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
