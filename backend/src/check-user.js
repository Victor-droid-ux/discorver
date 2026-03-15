"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function check() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅  Connected");

    const users = mongoose.connection.db.collection("users");

    // Find the user
    const user = await users.findOne({ email: "fabiennemantel75@gmail.com" });

    if (!user) {
      console.log("❌  User not found in database");
      process.exit(1);
    }

    console.log("✅  User found:");
    console.log("   _id:          ", user._id);
    console.log("   email:        ", user.email);
    console.log("   username:     ", user.username);
    console.log("   firstName:    ", user.firstName);
    console.log("   isActive:     ", user.isActive);
    console.log("   loginAttempts:", user.loginAttempts);
    console.log("   lockUntil:    ", user.lockUntil);
    console.log(
      "   password hash:",
      user.password ? user.password.substring(0, 20) + "..." : "MISSING",
    );

    // Test password
    const testPassword = "Fabirose@0866";
    const match = await bcrypt.compare(testPassword, user.password);
    console.log("");
    console.log(
      '   Password "Fabirose@0866" matches:',
      match ? "✅ YES" : "❌ NO",
    );

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌  Error:", err.message);
    process.exit(1);
  }
}

check();
