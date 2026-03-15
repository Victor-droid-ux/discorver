"use strict";

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

function generateToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
}

// ── Send OTP (Step 1 — validates credentials, sends code) ─────────────────────
exports.sendOtp = async (req, res, next) => {
  try {
    const raw = (req.body.email || req.body.username || "").trim();
    const loginId = raw.replace(/^@+/, "");
    const password = (req.body.password || "").trim();
    const channel = (req.body.channel || "email").toLowerCase(); // 'email' or 'phone'

    if (!loginId || !password) {
      return res
        .status(400)
        .json({
          success: false,
          message: "User ID and password are required.",
        });
    }

    const users = mongoose.connection.db.collection("users");

    const user = await users.findOne({
      $or: [
        { email: { $regex: `^${loginId}$`, $options: "i" } },
        { username: { $regex: `^${loginId}$`, $options: "i" } },
      ],
    });

    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid User ID or password." });
    }

    if (user.lockUntil && new Date(user.lockUntil) > new Date()) {
      const mins = Math.ceil((new Date(user.lockUntil) - Date.now()) / 60000);
      return res
        .status(423)
        .json({
          success: false,
          message: `Account locked. Try again in ${mins} minute(s).`,
        });
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      const attempts = (user.loginAttempts || 0) + 1;
      const update = { $set: { loginAttempts: attempts } };
      if (attempts >= 5)
        update.$set.lockUntil = new Date(Date.now() + 2 * 60 * 60 * 1000);
      await users.updateOne({ _id: user._id }, update);
      return res
        .status(401)
        .json({ success: false, message: "Invalid User ID or password." });
    }

    // Generate 6-digit OTP
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          otp,
          otpExpiry,
          otpChannel: channel,
          loginAttempts: 0,
          lockUntil: null,
        },
      },
    );

    const maskedEmail = maskEmail(user.email || "");
    const maskedPhone = maskPhone(
      user.phone || process.env.DEFAULT_PHONE || "+13026273319",
    );

    if (channel === "email") {
      await sendOtpEmail(user.email, otp, user.firstName || "Member");
      console.log(`[OTP] Code ${otp} sent via EMAIL to ${user.email}`);
    } else {
      const phone = user.phone || process.env.DEFAULT_PHONE || "+13026273319";
      await sendOtpSms(phone, otp);
      console.log(`[OTP] Code ${otp} sent via SMS to ${phone}`);
    }

    res.json({
      success: true,
      message: "Verification code sent.",
      maskedEmail,
      maskedPhone,
      channel,
    });
  } catch (err) {
    console.error("[SEND-OTP] error:", err);
    next(err);
  }
};

// ── Verify OTP (Step 2 — validates code, returns JWT) ─────────────────────────
exports.verifyOtp = async (req, res, next) => {
  try {
    const raw = (req.body.email || req.body.username || "").trim();
    const loginId = raw.replace(/^@+/, "");
    const code = (req.body.otp || "").trim();

    if (!loginId || !code) {
      return res
        .status(400)
        .json({
          success: false,
          message: "User ID and verification code are required.",
        });
    }

    const users = mongoose.connection.db.collection("users");

    const user = await users.findOne({
      $or: [
        { email: { $regex: `^${loginId}$`, $options: "i" } },
        { username: { $regex: `^${loginId}$`, $options: "i" } },
      ],
    });

    if (!user) {
      return res
        .status(401)
        .json({
          success: false,
          message: "Invalid session. Please log in again.",
        });
    }

    if (!user.otp || !user.otpExpiry) {
      return res
        .status(400)
        .json({
          success: false,
          message: "No verification code found. Please log in again.",
        });
    }

    if (new Date() > new Date(user.otpExpiry)) {
      await users.updateOne(
        { _id: user._id },
        { $unset: { otp: "", otpExpiry: "", otpChannel: "" } },
      );
      return res
        .status(400)
        .json({
          success: false,
          message: "Verification code expired. Please log in again.",
        });
    }

    if (user.otp !== code) {
      return res
        .status(401)
        .json({
          success: false,
          message: "Incorrect verification code. Please try again.",
        });
    }

    // OTP valid — clear it and issue JWT
    await users.updateOne(
      { _id: user._id },
      {
        $unset: { otp: "", otpExpiry: "", otpChannel: "" },
        $set: { lastLogin: new Date() },
      },
    );

    const token = generateToken({ id: user._id });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      success: true,
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        username: user.username,
      },
    });
  } catch (err) {
    console.error("[VERIFY-OTP] error:", err);
    next(err);
  }
};

// ── Login (kept for backward compat — now just an alias for sendOtp) ──────────
exports.login = async (req, res, next) => {
  return exports.sendOtp(req, res, next);
};

// ── Register ──────────────────────────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, username } = req.body;
    const users = mongoose.connection.db.collection("users");

    const exists = await users.findOne({
      $or: [
        { email: { $regex: `^${email}$`, $options: "i" } },
        { username: { $regex: `^${username}$`, $options: "i" } },
      ],
    });

    if (exists) {
      return res
        .status(409)
        .json({
          success: false,
          message: "An account with that email or username already exists.",
        });
    }

    const hash = await bcrypt.hash(password, 12);
    const result = await users.insertOne({
      firstName,
      lastName,
      email: email.toLowerCase(),
      username,
      password: hash,
      isActive: true,
      loginAttempts: 0,
      createdAt: new Date(),
    });

    const token = generateToken({ id: result.insertedId });
    res
      .status(201)
      .json({
        success: true,
        token,
        user: { id: result.insertedId, firstName, lastName, email },
      });
  } catch (err) {
    next(err);
  }
};

// ── Get current user ──────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    const users = mongoose.connection.db.collection("users");
    const user = await users.findOne(
      { _id: new mongoose.Types.ObjectId(req.user.id) },
      { projection: { password: 0 } },
    );
    if (!user)
      return res
        .status(404)
        .json({ success: false, message: "User not found." });
    res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
};

// ── Logout ────────────────────────────────────────────────────────────────────
exports.logout = (req, res) => {
  res.clearCookie("token");
  res.json({ success: true, message: "Logged out." });
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function maskEmail(email) {
  if (!email || !email.includes("@")) return "e***@***.com";
  const [local, domain] = email.split("@");
  const masked =
    local[0] +
    "*".repeat(Math.max(local.length - 2, 2)) +
    local[local.length - 1];
  const [domName, ...domParts] = domain.split(".");
  return `${masked}@${domName[0]}***.${domParts.join(".")}`;
}

function maskPhone(phone) {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "***-***-" + digits;
  return "***-***-" + digits.slice(-4);
}

async function sendOtpEmail(to, otp, name) {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER) {
    console.log(`[OTP EMAIL - DEV MODE] To: ${to} | Code: ${otp}`);
    return;
  }
  const nodemailer = require("nodemailer");
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || "587"),
    secure: process.env.SMTP_PORT === "465",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  // Display name is "Account Security" — sender is your own domain (e.g. security@yourdomain.com)
  // Set SMTP_FROM in .env to: "Account Security" <security@yourdomain.com>
  const fromAddr =
    process.env.SMTP_FROM || `"Account Security" <${process.env.SMTP_USER}>`;

  const year = new Date().getFullYear();

  await transporter.sendMail({
    from: fromAddr,
    to,
    subject: `${otp} is your sign-in verification code`,
    html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>Verification Code</title>
</head>
<body style="margin:0;padding:0;background:#f0f2f5;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f0f2f5;padding:40px 0;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">

          <!-- Header -->
          <tr>
            <td align="center" style="padding-bottom:24px;">
              <table cellpadding="0" cellspacing="0" style="background:#23233f;border-radius:12px 12px 0 0;width:100%;">
                <tr>
                  <td align="center" style="padding:28px 40px;">
                    <img src="https://www.discover.com/content/dam/discover/en_us/global/logos/discover-logo.svg"
                         alt="Discover" height="26"
                         style="display:block;filter:brightness(0) invert(1);"
                         onerror="this.style.display='none'" />
                  </td>
                </tr>
                <tr>
                  <td align="center" style="padding:0 40px 28px;">
                    <span style="display:inline-block;background:rgba(247,109,0,0.15);border:1px solid rgba(247,109,0,0.35);border-radius:20px;padding:5px 16px;font-size:12px;font-weight:600;color:#ffaa55;letter-spacing:0.08em;text-transform:uppercase;">Security Alert</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="background:#ffffff;padding:40px;border-left:1px solid #e8e9ef;border-right:1px solid #e8e9ef;">
              <p style="margin:0 0 8px;font-size:22px;font-weight:700;color:#23233f;">Verify your identity</p>
              <p style="margin:0 0 28px;font-size:15px;color:#555570;line-height:1.6;">
                Hi ${name}, we received a sign-in request for your account.
                Use the verification code below to complete the process.
                This code is valid for <strong style="color:#23233f;">10 minutes</strong>.
              </p>

              <!-- OTP Box -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td align="center" style="background:#f4f5f8;border:2px dashed #d0d2de;border-radius:12px;padding:32px 20px;">
                    <p style="margin:0 0 6px;font-size:11px;font-weight:600;color:#9899b0;letter-spacing:0.12em;text-transform:uppercase;">Your verification code</p>
                    <p style="margin:0;font-size:42px;font-weight:800;letter-spacing:16px;color:#23233f;font-family:'Courier New',monospace;">${otp}</p>
                  </td>
                </tr>
              </table>

              <!-- Steps -->
              <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:28px;">
                <tr>
                  <td style="background:#fff8f0;border-left:4px solid #f76d00;border-radius:0 8px 8px 0;padding:16px 20px;">
                    <p style="margin:0;font-size:13px;color:#555570;line-height:1.6;">
                      Enter this code on the sign-in screen within the next 10 minutes to access your account.
                      <strong style="color:#f76d00;">Do not share this code with anyone.</strong>
                      Discover will never ask for your code by phone or email.
                    </p>
                  </td>
                </tr>
              </table>

              <hr style="border:none;border-top:1px solid #e8e9ef;margin:28px 0;" />

              <!-- Didn't request -->
              <table width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td width="40" valign="top" style="padding-top:2px;">
                    <div style="width:28px;height:28px;border-radius:50%;background:#fdecea;display:flex;align-items:center;justify-content:center;font-size:14px;">⚠️</div>
                  </td>
                  <td style="padding-left:12px;">
                    <p style="margin:0 0 4px;font-size:13px;font-weight:700;color:#c8331a;">Didn't request this?</p>
                    <p style="margin:0;font-size:13px;color:#555570;line-height:1.6;">
                      If you did not attempt to sign in, your account may be at risk.
                      Please call us immediately at <strong style="color:#23233f;">1-800-347-2683</strong>
                      or visit your account settings to change your password.
                    </p>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#f4f5f8;padding:24px 40px;border:1px solid #e8e9ef;border-top:none;border-radius:0 0 12px 12px;">
              <p style="margin:0 0 8px;font-size:11px;color:#9899b0;text-align:center;line-height:1.6;">
                This is an automated security message. Please do not reply to this email.
              </p>
              <p style="margin:0 0 8px;font-size:11px;color:#9899b0;text-align:center;line-height:1.6;">
                © ${year} Discover Financial Services. All rights reserved.<br/>
                2500 Lake Cook Road, Riverwoods, IL 60015
              </p>
              <p style="margin:0;font-size:11px;color:#c0c1d0;text-align:center;">
                <a href="#" style="color:#c0c1d0;text-decoration:underline;">Privacy Policy</a>
                &nbsp;·&nbsp;
                <a href="#" style="color:#c0c1d0;text-decoration:underline;">Terms of Use</a>
                &nbsp;·&nbsp;
                <a href="#" style="color:#c0c1d0;text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    // Plain text fallback
    text: `Hi ${name},\n\nYour Discover verification code is: ${otp}\n\nThis code expires in 10 minutes. Do not share it with anyone.\n\nIf you did not request this code, call 1-800-347-2683 immediately.\n\n© ${year} Discover Financial Services`,
  });
}

async function sendOtpSms(phone, otp) {
  if (
    process.env.TWILIO_SID &&
    process.env.TWILIO_TOKEN &&
    process.env.TWILIO_FROM
  ) {
    const twilio = require("twilio");
    const client = twilio(process.env.TWILIO_SID, process.env.TWILIO_TOKEN);
    await client.messages.create({
      body: `Your Discover verification code is: ${otp}. Valid 10 min. Do not share.`,
      from: process.env.TWILIO_FROM,
      to: phone,
    });
    return;
  }
  if (
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMS_GATEWAY
  ) {
    const digits = phone.replace(/\D/g, "");
    await sendOtpEmail(`${digits}@${process.env.SMS_GATEWAY}`, otp, "Member");
    return;
  }
  console.log(`[OTP SMS - DEV MODE] To: ${phone} | Code: ${otp}`);
}
