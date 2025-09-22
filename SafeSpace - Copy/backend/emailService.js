import nodemailer from "nodemailer";

export async function sendEmail(to, subject, text, html = null) {
  try {
    // Create transporter with Gmail
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_USER,   // your Gmail
        pass: process.env.GMAIL_PASS,   // your App Password
      },
    });

    // Mail options
    const mailOptions = {
      from: `"SafeSpace AI" <${process.env.GMAIL_USER}>`,
      to,
      subject,
      text,
      html: html || `<p>${text}</p>`,
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);
    console.log("✅ Email sent:", info.response);
    return true;
  } catch (err) {
    console.error("❌ Error sending email:", err);
    return false;
  }
}
