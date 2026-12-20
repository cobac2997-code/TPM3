// Format respons JSON seragam:
//   sukses: { success: true, message, data }
//   gagal : { success: false, message, errors? }

class ApiError extends Error {
  constructor(statusCode, message, errors) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

const sendSuccess = (res, data, message = "OK", statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

const sendCreated = (res, data, message = "Data berhasil dibuat") =>
  sendSuccess(res, data, message, 201);

const sendNoContent = (res) => res.status(204).end();

module.exports = { ApiError, sendSuccess, sendCreated, sendNoContent };
