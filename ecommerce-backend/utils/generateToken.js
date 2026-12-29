const jwt = require("jsonwebtoken");

/**
 * Signs a JWT embedding the user's id, so protected routes can identify
 * who is making the request without hitting the DB on every check
 * (the DB lookup still happens in the auth middleware for freshness).
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

module.exports = generateToken;
