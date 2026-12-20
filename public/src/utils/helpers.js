/**
 * Utilitas murni: validasi form (sisi klien) dan pemformatan teks.
 * Validasi final tetap dilakukan server; ini hanya untuk umpan balik cepat.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const formatTelemetrySummary = ({ humidity, temperature }) =>
  `${humidity}% RH · ${temperature}°C`;

export const formatRelativeTime = (isoString) => {
  const time = new Date(isoString).getTime();
  if (Number.isNaN(time)) return "";

  const diffSeconds = Math.round((Date.now() - time) / 1000);
  if (diffSeconds < 60) return "Baru saja";
  if (diffSeconds < 3600) return `${Math.floor(diffSeconds / 60)} menit lalu`;
  if (diffSeconds < 86400) return `${Math.floor(diffSeconds / 3600)} jam lalu`;
  return `${Math.floor(diffSeconds / 86400)} hari lalu`;
};

export const validateAuthInput = ({ email, password, name }, mode = "login") => {
  const errors = {};

  if (mode === "register" && name && name.trim().length < 2) {
    errors.name = "Nama minimal 2 karakter.";
  }

  if (!email || !EMAIL_PATTERN.test(email.trim())) {
    errors.email = "Masukkan alamat email yang valid.";
  }

  if (!password || password.length < 6) {
    errors.password = "Password minimal 6 karakter.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};

export const validateSpecimenInput = (payload, imageFile = null) => {
  const { name, biomeId, humidity, temperature, curatorEmail, status } = payload;
  const errors = {};

  if (!name || name.trim().length < 3) {
    errors.name = "Nama spesimen minimal 3 karakter.";
  }

  if (!biomeId) {
    errors.biomeId = "Pilih salah satu tipe bioma.";
  }

  const parsedHumidity = Number(humidity);
  if (
    humidity === "" ||
    !Number.isInteger(parsedHumidity) ||
    parsedHumidity < 10 ||
    parsedHumidity > 100
  ) {
    errors.humidity = "Kelembapan harus bilangan bulat 10% - 100%.";
  }

  const parsedTemp = Number(temperature);
  if (temperature === "" || Number.isNaN(parsedTemp) || parsedTemp < 5 || parsedTemp > 45) {
    errors.temperature = "Suhu harus antara 5°C - 45°C.";
  }

  if (!curatorEmail || !EMAIL_PATTERN.test(curatorEmail.trim())) {
    errors.curatorEmail = "Masukkan alamat email kurator yang valid.";
  }

  if (!status) {
    errors.status = "Pilih status ekosistem.";
  }

  if (imageFile) {
    if (!ALLOWED_IMAGE_TYPES.has(imageFile.type)) {
      errors.image = "Format gambar harus JPG, PNG, WEBP, atau GIF.";
    } else if (imageFile.size > MAX_IMAGE_BYTES) {
      errors.image = "Ukuran gambar maksimal 2 MB.";
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
};
