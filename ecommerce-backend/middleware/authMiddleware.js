const jwt = require("jsonwebtoken");
const User = require("../models/User");

/**
 * Verifies the Bearer token on the Authorization header, loads the
 * corresponding user, and attaches it to req.user. Runs before any
 * protected route handler.
 */
const protect = async (req, res, next) => {
  let token;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    token = authHeader.split(" ")[1];
  }

  if (!token) {
    const error = new Error("Not authorized, no token provided");
    error.statusCode = 401;
    return next(error);
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      const error = new Error("Not authorized, user no longer exists");
      error.statusCode = 401;
      return next(error);
    }

    next();
  } catch (err) {
    const error = new Error("Not authorized, token invalid or expired");
    error.statusCode = 401;
    next(error);
  }
};

/**
 * Restricts a route to specific roles. Use after `protect`, e.g.
 * router.post("/products", protect, authorize("admin"), createProduct)
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      const error = new Error("Not authorized to perform this action");
      error.statusCode = 403;
      return next(error);
    }
    next();
  };
};

module.exports = { protect, authorize };
