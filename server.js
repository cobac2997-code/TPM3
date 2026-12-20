const app = require("./app");
const prisma = require("./src/utils/prismaClient");
const { port } = require("./src/config/app.config");

const server = app.listen(port, () => {
  console.log(`TerraPulse API berjalan di http://localhost:${port}`);
  console.log(`  UI  : http://localhost:${port}/`);
  console.log(`  API : http://localhost:${port}/api/specimens`);
});

const shutdown = async () => {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
