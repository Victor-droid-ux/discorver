const jwt = require("jsonwebtoken");
const User = require("../models/User");

const protect = async (req, res, next) => {
  let token;
  if (req.headers.authorization?.startsWith("Bearer ")) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.discover_token) {
    token = req.cookies.discover_token;
  }
  if (!token) {
    return res
      .status(401)
      .json({ success: false, message: "Not authorized. Please log in." });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user)
      return res
        .status(401)
        .json({ success: false, message: "User no longer exists." });
    if (!user.isActive)
      return res
        .status(403)
        .json({ success: false, message: "Account deactivated." });
    req.user = user;
    next();
  } catch (err) {
    const msg =
      err.name === "TokenExpiredError"
        ? "Session expired. Please log in again."
        : "Invalid token.";
    res.status(401).json({ success: false, message: msg });
  }
};

module.exports = { protect };
