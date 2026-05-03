// ============================================================
//  portfolio-backend / server.js
//  Receives contact form data → sends email to Dhushitha
// ============================================================

require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const nodemailer = require("nodemailer");

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────
app.use(express.json());

// Allow requests from your deployed frontend domain
// During local dev, also allows localhost
const allowedOrigins = [
  "http://localhost:5500",         // VS Code Live Server
  "http://127.0.0.1:5500",
  "http://localhost:3000",
  process.env.FRONTEND_URL || "*", // e.g. https://dhushitha.netlify.app
];

app.use(cors({
  origin: (origin, callback) => {
    // Allow if no origin (curl/Postman) or origin matches list
    if (!origin || allowedOrigins.includes("*") || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS not allowed for: " + origin));
    }
  },
}));

// ── Nodemailer Transporter ──────────────────────────────────
// Uses Gmail with an App Password (NOT your normal Gmail password).
// Instructions to generate App Password:
//   1. Go to myaccount.google.com → Security → 2-Step Verification (enable it)
//   2. Then go to myaccount.google.com/apppasswords
//   3. Create a new app password → copy the 16-char code → paste in .env
const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,  // your Gmail: dhushitha1359@gmail.com
    pass: process.env.GMAIL_PASS,  // 16-char App Password from Google
  },
});

// ── Helper: validate email format ──────────────────────────
const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

// ── Health check route ──────────────────────────────────────
app.get("/", (req, res) => {
  res.json({ status: "ok", message: "Portfolio backend is running ✅" });
});

// ── POST /contact ───────────────────────────────────────────
app.post("/contact", async (req, res) => {
  const { name, email, subject, message } = req.body;

  // Input validation
  if (!name || !email || !subject || !message) {
    return res.status(400).json({ success: false, error: "All fields are required." });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ success: false, error: "Invalid email address." });
  }
  if (message.length < 10) {
    return res.status(400).json({ success: false, error: "Message is too short." });
  }

  try {
    // ── Email that lands in YOUR inbox ──
    await transporter.sendMail({
      from: `"Portfolio Contact" <${process.env.GMAIL_USER}>`,
      to: process.env.GMAIL_USER, // sends to yourself: dhushitha1359@gmail.com
      replyTo: email,             // reply directly goes to the person who messaged you
      subject: `[Portfolio] ${subject}`,
      html: `
        <div style="font-family:Arial,sans-serif; max-width:600px; margin:auto; padding:24px; border:1px solid #e5e7eb; border-radius:12px;">
          <h2 style="color:#f59e0b; margin-bottom:4px;">📬 New Portfolio Message</h2>
          <p style="color:#6b7280; font-size:13px; margin-bottom:24px;">Someone reached out through your portfolio contact form.</p>

          <table style="width:100%; border-collapse:collapse;">
            <tr>
              <td style="padding:8px 12px; background:#f9fafb; border-radius:6px; font-weight:600; color:#374151; width:100px;">Name</td>
              <td style="padding:8px 12px; color:#111827;">${name}</td>
            </tr>
            <tr>
              <td style="padding:8px 12px; font-weight:600; color:#374151;">Email</td>
              <td style="padding:8px 12px; color:#111827;"><a href="mailto:${email}" style="color:#f59e0b;">${email}</a></td>
            </tr>
            <tr>
              <td style="padding:8px 12px; background:#f9fafb; border-radius:6px; font-weight:600; color:#374151;">Subject</td>
              <td style="padding:8px 12px; color:#111827;">${subject}</td>
            </tr>
          </table>

          <div style="margin-top:20px; padding:16px; background:#fffbeb; border-left:4px solid #f59e0b; border-radius:6px;">
            <p style="font-weight:600; color:#374151; margin-bottom:8px;">Message:</p>
            <p style="color:#374151; line-height:1.7; white-space:pre-wrap;">${message}</p>
          </div>

          <p style="margin-top:20px; font-size:12px; color:#9ca3af;">
            Hit "Reply" to respond directly to ${name} at ${email}
          </p>
        </div>
      `,
    });

    // ── Auto-reply to the person who messaged you ──
    await transporter.sendMail({
      from: `"Dhushitha M" <${process.env.GMAIL_USER}>`,
      to: email,
      subject: `Thanks for reaching out, ${name}!`,
      html: `
        <div style="font-family:Arial,sans-serif; max-width:600px; margin:auto; padding:24px; border:1px solid #e5e7eb; border-radius:12px;">
          <h2 style="color:#f59e0b;">Thanks for your message, ${name}! 👋</h2>
          <p style="color:#374151; line-height:1.7;">
            I received your message and will get back to you as soon as possible — usually within 24–48 hours.
          </p>
          <p style="color:#374151; line-height:1.7;">
            In the meantime, feel free to check out my projects on 
            <a href="https://github.com/dhushitha1359" style="color:#f59e0b;">GitHub</a> 
            or connect on 
            <a href="https://linkedin.com/in/dhushitha-95a74228b/" style="color:#f59e0b;">LinkedIn</a>.
          </p>
          <hr style="border:none; border-top:1px solid #e5e7eb; margin:20px 0;" />
          <p style="font-size:13px; color:#6b7280;">
            — Dhushitha M · Full Stack Developer · Chennai, India
          </p>
        </div>
      `,
    });

    console.log(`✅ Contact email sent from ${name} <${email}>`);
    return res.status(200).json({ success: true, message: "Email sent successfully." });

  } catch (err) {
    console.error("❌ Email error:", err.message);
    return res.status(500).json({ success: false, error: "Failed to send email. Try again later." });
  }
});

// ── Start Server ────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🚀 Portfolio backend running on http://localhost:${PORT}`);
  console.log(`   POST http://localhost:${PORT}/contact\n`);
});
