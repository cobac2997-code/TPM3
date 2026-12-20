const nodemailer = require("nodemailer");
const { mail } = require("./app.config");

const isMailerConfigured = () =>
  Boolean(
    mail.host &&
      mail.user &&
      mail.pass &&
      mail.user !== "your_mailtrap_username" &&
      mail.pass !== "your_mailtrap_password"
  );

const createTransporter = () =>
  nodemailer.createTransport({
    host: mail.host,
    port: mail.port,
    secure: mail.port === 465,
    auth: {
      user: mail.user,
      pass: mail.pass,
    },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
  });

/**
 * Mengirim welcome email setelah registrasi berhasil.
 * Kegagalan pengiriman email ditangani aman agar tidak mengganggu proses registrasi.
 */
const sendWelcomeEmail = async ({ to, name }) => {
  if (!isMailerConfigured()) {
    console.warn("Mailtrap belum dikonfigurasi di .env. Welcome email dilewati.");
    return { sent: false, reason: "mailer_not_configured" };
  }

  const displayName = name || to.split("@")[0];
  const transporter = createTransporter();

  try {
    const info = await transporter.sendMail({
      from: mail.from,
      to,
      subject: "Selamat Datang di TerraPulse Lab",
      text: [
        `Halo ${displayName},`,
        "",
        "Akun kurator TerraPulse Lab Anda berhasil dibuat.",
        "Anda sekarang dapat masuk menggunakan email dan password Anda untuk mengelola data spesimen beserta foto habitatnya.",
        "",
        "Salam,",
        "Tim TerraPulse Lab",
      ].join("\n"),
      html: `
        <div style="font-family: Arial, sans-serif; color: #111a15; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #d1dfd6; border-radius: 8px;">
          <h2 style="margin-top: 0; color: #10b981;">Selamat Datang di TerraPulse Lab</h2>
          <p>Halo <strong>${displayName}</strong>,</p>
          <p>Akun kurator TerraPulse Lab Anda berhasil didaftarkan.</p>
          <p>Sekarang Anda dapat masuk dan mengelola spesimen botani langka, mengunggah foto habitat, serta memantau status ekosistem secara aman.</p>
          <hr style="border: none; border-top: 1px solid #e5ece8; margin: 20px 0;" />
          <p style="font-size: 12px; color: #5c7064; margin-bottom: 0;">Email ini dikirim otomatis oleh TerraPulse Bio-Habitat &amp; Rare Specimen Lab.</p>
        </div>
      `,
    });

    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.warn(`Gagal mengirim welcome email ke ${to}: ${error.message}`);
    return { sent: false, reason: error.message };
  }
};

module.exports = { sendWelcomeEmail };
