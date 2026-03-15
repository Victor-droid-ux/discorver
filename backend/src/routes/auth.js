"use strict";
const express = require("express");
const rateLimit = require("express-rate-limit");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/auth");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  message: {
    success: false,
    message: "Too many login attempts. Try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  message: {
    success: false,
    message: "Too many OTP requests. Please wait 10 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: {
    success: false,
    message: "Too many sign-up attempts. Try again in an hour.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Public
router.post("/register", registerLimiter, authController.register);
router.post("/login", loginLimiter, authController.login); // backward compat
router.post("/send-otp", loginLimiter, authController.sendOtp); // Step 1
router.post("/verify-otp", otpLimiter, authController.verifyOtp); // Step 2

// Protected
router.get("/me", protect, authController.getMe);
router.post("/logout", protect, authController.logout);

module.exports = router;
