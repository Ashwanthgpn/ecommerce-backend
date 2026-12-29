const express = require("express");
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} = require("../controllers/orderController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

// All order routes require a logged-in user
router.use(protect);

router.post("/", createOrder);
router.get("/my", getMyOrders);
router.get("/", authorize("admin"), getAllOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", authorize("admin"), updateOrderStatus);

module.exports = router;
