const errorHandler = (err, req, res, next) => {
  console.error("[ERROR]", err.message || err);
  if (err.message?.startsWith("CORS")) {
    return res.status(403).json({ success: false, message: err.message });
  }
  const status = err.statusCode || 500;
  res.status(status).json({
    success: false,
    message:
      process.env.NODE_ENV === "production"
        ? "Something went wrong. Please try again."
        : err.message,
  });
};

module.exports = errorHandler;
