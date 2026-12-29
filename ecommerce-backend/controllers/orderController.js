const Order = require("../models/Order");
const Product = require("../models/Product");

// @desc    Create a new order for the logged-in user
// @route   POST /api/orders
// @access  Private
// @body    { items: [{ productId, quantity }] }
const createOrder = async (req, res, next) => {
  try {
    const { items } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      const error = new Error("Order must include at least one item");
      error.statusCode = 400;
      return next(error);
    }

    const orderItems = [];
    let totalAmount = 0;

    // Validate every product and its stock before creating anything.
    // We look products up one at a time so we can report exactly which
    // item failed, rather than a generic "something went wrong".
    for (const { productId, quantity } of items) {
      if (!productId || !quantity || quantity < 1) {
        const error = new Error(
          "Each item needs a valid productId and a quantity of at least 1"
        );
        error.statusCode = 400;
        return next(error);
      }

      const product = await Product.findById(productId);
      if (!product) {
        const error = new Error(`Product not found: ${productId}`);
        error.statusCode = 404;
        return next(error);
      }

      if (product.stock < quantity) {
        const error = new Error(
          `Insufficient stock for "${product.name}" — only ${product.stock} left`
        );
        error.statusCode = 409;
        return next(error);
      }

      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity,
      });

      totalAmount += product.price * quantity;

      // Decrement stock now that we know the order can go through
      product.stock -= quantity;
      await product.save();
    }

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      totalAmount,
    });

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get the logged-in user's own orders
// @route   GET /api/orders/my
// @access  Private
const getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({
      createdAt: -1,
    });
    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single order by id (owner or admin only)
// @route   GET /api/orders/:id
// @access  Private
const getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      const error = new Error("Order not found");
      error.statusCode = 404;
      return next(error);
    }

    const isOwner = order.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
      const error = new Error("Not authorized to view this order");
      error.statusCode = 403;
      return next(error);
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/orders
// @access  Private/Admin
const getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private/Admin
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "paid", "shipped", "delivered", "cancelled"];

    if (!validStatuses.includes(status)) {
      const error = new Error(`Status must be one of: ${validStatuses.join(", ")}`);
      error.statusCode = 400;
      return next(error);
    }

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );

    if (!order) {
      const error = new Error("Order not found");
      error.statusCode = 404;
      return next(error);
    }

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
};
