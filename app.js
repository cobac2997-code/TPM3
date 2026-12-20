const path = require("path");
const express = require("express");
const cors = require("cors");
const { corsOrigins } = require("./src/config/app.config");
const apiRoutes = require("./src/routes");
const { notFoundHandler, errorHandler } = require("./src/middlewares/errorHandler");

const app = express();

app.use(cors(corsOrigins.length > 0 ? { origin: corsOrigins } : undefined));
app.use(express.json());

// Frontend (UI) dan gambar upload disajikan dari origin yang sama dengan API.
app.use(express.static(path.join(__dirname, "public")));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
