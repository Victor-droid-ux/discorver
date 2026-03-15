"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function seed() {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅  Connected");

    const users = mongoose.connection.db.collection("users");
    const hash = await bcrypt.hash("Fabirose@0866", 12);

    // Find by email (already exists from previous attempt)
    const existing = await users.findOne({
      email: "fabiennemantel75@gmail.com",
    });

    if (existing) {
      console.log(
        "ℹ️   Found existing user — updating username and password...",
      );
      await users.updateOne(
        { email: "fabiennemantel75@gmail.com" },
        {
          $set: {
            firstName: "Fabienne",
            lastName: "Mantel Rosalia",
            username: "Fabiennemantel75",
            password: hash,
            isActive: true,
            loginAttempts: 0,
            lockUntil: null,
          },
        },
      );
      console.log("✅  User updated successfully!");
    } else {
      await users.insertOne({
        firstName: "Fabienne",
        lastName: "Mantel Rosalia",
        email: "fabiennemantel75@gmail.com",
        username: "Fabiennemantel75",
        password: hash,
        isActive: true,
        loginAttempts: 0,
        createdAt: new Date(),
      });
      console.log("✅  User created successfully!");
    }

    console.log("");
    console.log("─────────────────────────────");
    console.log("  User ID:  Fabiennemantel75");
    console.log("  Password: Fabirose@0866");
    console.log("─────────────────────────────");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("❌  Error:", err.message);
    process.exit(1);
  }
}

seed();
