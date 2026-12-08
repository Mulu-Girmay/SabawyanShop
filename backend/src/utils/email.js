import nodemailer from "nodemailer";
import logger from "./logger.js";

// Create transporter lazily so missing SMTP config in dev/test doesn't crash boot
const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }
  return nodemailer.createTransport({
    host: process.env.EMAIL_HOST || "smtp.gmail.com",
    port: parseInt(process.env.EMAIL_PORT, 10) || 587,
    secure: process.env.EMAIL_SECURE === "true",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });
};

export const sendEmail = async (options) => {
  try {
    const transporter = createTransporter();
    if (!transporter) {
      logger.info(`[Email-Dev] To: ${options.to} | Subject: ${options.subject}`);
      return { messageId: `dev-${Date.now()}`, simulated: true };
    }

    const mailOptions = {
      from: `SabawyanShop <${process.env.EMAIL_USER}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    };

    const info = await transporter.sendMail(mailOptions);
    logger.info(`Email sent to ${options.to}: ${info.messageId}`);
    return info;
  } catch (error) {
    logger.error("Send email error:", error);
    throw error;
  }
};

export const sendWelcomeEmail = async (email, username) => {
  if (!email) return;
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: #1e4d2b; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background: #f9f9f9; }
        .button { display: inline-block; padding: 10px 20px; background: #1e4d2b; color: white; text-decoration: none; border-radius: 5px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Welcome to SabawyanShop!</h1>
        </div>
        <div class="content">
          <h2>Hello ${username}!</h2>
          <p>Welcome to SabawyanShop - Ethiopia's cultural marketplace for buying, selling, renting, and custom-tailored heritage items.</p>
          <p>
            <a href="${process.env.CLIENT_URL || ""}" class="button">Explore SabawyanShop</a>
          </p>
          <p>Warm regards,<br>The SabawyanShop Team</p>
        </div>
      </div>
    </body>
    </html>
  `;

  await sendEmail({
    to: email,
    subject: "Welcome to SabawyanShop!",
    html,
  });
};
