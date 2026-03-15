"use strict";

const path = require("path");
const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const { createProxyMiddleware } = require("http-proxy-middleware");

require("dotenv").config();
const connectDB = require("./config/db");
const authRoutes = require("./routes/auth");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

// ── Database ──────────────────────────────────────────────────────────────────
connectDB();

// ── CORS ──────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  "http://localhost:5000",
  "http://127.0.0.1:5000",
  "http://localhost:3000",
  "http://127.0.0.1:5500",
  ...(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
];

app.use(
  cors({
    origin: function (origin, cb) {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

// ── Body / cookie parsers ─────────────────────────────────────────────────────
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

// ── Logging ───────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV === "development") app.use(morgan("dev"));

// ── Global rate limit ─────────────────────────────────────────────────────────
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

// ── Health check ──────────────────────────────────────────────────────────────
app.get("/health", (req, res) => res.json({ status: "ok", ts: new Date() }));

// ── Auth API routes ───────────────────────────────────────────────────────────
app.use("/api/auth", authRoutes);

// ── Serve local frontend files FIRST (before proxy) ──────────────────────────
//    If the file exists on disk it gets served immediately.
//    Only requests for files that don't exist locally fall through to the proxy.
const FRONTEND_DIR = path.join(__dirname, "..", "..", "frontend");
app.use(express.static(FRONTEND_DIR));

// ── Asset proxy — fallback for anything not found locally ────────────────────
const DISCOVER_ORIGIN = "https://www.discover.com";

const proxyOptions = {
  target: DISCOVER_ORIGIN,
  changeOrigin: true,
  secure: true,
  on: {
    proxyReq: (proxyReq) => {
      proxyReq.setHeader(
        "User-Agent",
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      );
      proxyReq.setHeader("Referer", "https://www.discover.com/");
      proxyReq.setHeader("Accept", "*/*");
      proxyReq.setHeader("Accept-Language", "en-US,en;q=0.9");
      proxyReq.removeHeader("x-forwarded-for");
    },
    error: (err, req, res) => {
      console.error("[proxy] error:", err.message);
      res.status(502).send("Proxy error fetching asset");
    },
  },
};

app.use("/etc.clientlibs", createProxyMiddleware(proxyOptions));
app.use("/content/dam", createProxyMiddleware(proxyOptions));
app.use("/content/discover", createProxyMiddleware(proxyOptions));
app.use("/jsZyXR9V12rPTEz0f5gj", createProxyMiddleware(proxyOptions));

// ── Fallback: serve index.html for unmatched routes ───────────────────────────
app.get("/{*path}", (req, res) => {
  const requestedFile = path.join(FRONTEND_DIR, req.path);
  const fs = require("fs");
  // If an exact .html file exists, serve it
  if (fs.existsSync(requestedFile + ".html")) {
    return res.sendFile(requestedFile + ".html");
  }
  if (fs.existsSync(requestedFile) && fs.statSync(requestedFile).isFile()) {
    return res.sendFile(requestedFile);
  }
  // Fallback to index.html
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

// ── Error handler ─────────────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀  Server running on http://localhost:${PORT}`);
  console.log(`🔀  Asset proxy  → ${DISCOVER_ORIGIN} (fallback only)`);
  console.log(`📁  Frontend     → ${FRONTEND_DIR}`);
});
