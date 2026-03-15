const jwt = require("jsonwebtoken");

/**
 * Sign a JWT for a given user ID.
 */
const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });

/**
 * Send a JSON response that includes the signed token
 * and sets an HttpOnly cookie as well.
 */
const sendTokenResponse = (res, statusCode, user, message) => {
  const token = signToken(user._id);

  const cookieOptions = {
    expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  };

  res.status(statusCode).cookie("discover_token", token, cookieOptions).json({
    success: true,
    message,
    token,
    user: user.toSafeObject(),
  });
};

module.exports = { signToken, sendTokenResponse };
