const mongoose = require("mongoose");
const Order = require("../models/Order");
const Product = require("../models/Product");
const User = require("../models/User");

const ALLOWED_STATUSES = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

const rollbackStock = async (decrementedItems) => {
  for (const item of decrementedItems) {
    await Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } });
  }
};

// @desc    Place a new Cash on Delivery order from user's cart
// @route   POST /api/orders
// @access  Private
const createOrder = async (req, res) => {
  const decrementedItems = [];
  try {
    const { shippingAddress } = req.body;

    if (!shippingAddress) {
      return res.status(400).json({ message: "Shipping address is required." });
    }

    const fullName = String(shippingAddress.fullName || "").trim();
    const phone = String(shippingAddress.phone || "").trim();
    const address = String(shippingAddress.address || "").trim();
    const city = String(shippingAddress.city || "").trim();
    const postalCode = String(shippingAddress.postalCode || "").trim();

    if (fullName.length < 2) {
      return res.status(400).json({ message: "Full name must be at least 2 characters." });
    }
    if (phone.replace(/\D/g, "").length < 7) {
      return res.status(400).json({ message: "Please provide a valid phone number (at least 7 digits)." });
    }
    if (address.length < 5) {
      return res.status(400).json({ message: "Street address must be at least 5 characters." });
    }
    if (city.length < 2 || postalCode.length < 3) {
      return res.status(400).json({ message: "Valid city and postal code are required." });
    }

    const user = await User.findById(req.user._id).populate("cart.product");
    if (!user || !user.cart.length) {
      return res.status(400).json({ message: "Your cart is empty." });
    }

    const validCartItems = user.cart.filter((item) => item.product !== null);
    if (!validCartItems.length) {
      user.cart = [];
      await user.save();
      return res.status(400).json({ message: "Your cart contains no available products." });
    }

    const orderItems = [];
    let totalPrice = 0;

    // Atomically reserve stock per product to prevent negative stock under concurrent requests
    for (const item of validCartItems) {
      const updatedProduct = await Product.findOneAndUpdate(
        { _id: item.product._id, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } },
        { new: true }
      );

      if (!updatedProduct) {
        await rollbackStock(decrementedItems);
        const latestProduct = await Product.findById(item.product._id);
        if (!latestProduct) {
          return res.status(404).json({ message: `Product ${item.product.name} is no longer available.` });
        }
        return res.status(400).json({
          message: `Insufficient stock for ${latestProduct.name}. Available: ${latestProduct.stock}.`,
        });
      }

      decrementedItems.push({ product: updatedProduct._id, quantity: item.quantity });

      orderItems.push({
        product: updatedProduct._id,
        name: updatedProduct.name,
        price: updatedProduct.price,
        quantity: item.quantity,
        image: updatedProduct.image || "",
      });

      totalPrice += updatedProduct.price * item.quantity;
    }

    const order = await Order.create({
      user: user._id,
      items: orderItems,
      shippingAddress: { fullName, phone, address, city, postalCode },
      paymentMethod: "Cash on Delivery",
      totalPrice: Number(totalPrice.toFixed(2)),
      status: "Pending",
    });

    user.cart = [];
    await user.save();

    return res.status(201).json({
      message: "Order placed successfully with Cash on Delivery.",
      order,
    });
  } catch (error) {
    if (decrementedItems.length) {
      await rollbackStock(decrementedItems).catch(() => {});
    }
    return res.status(500).json({ message: "Failed to place order.", error: error.message });
  }
};

// @desc    Get logged-in user's orders
// @route   GET /api/orders/my
// @access  Private
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch your orders.", error: error.message });
  }
};

// @desc    Get all orders (Admin)
// @route   GET /api/orders
// @access  Admin
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });
    return res.status(200).json({ orders });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch all orders.", error: error.message });
  }
};

// @desc    Update order status (Admin)
// @route   PUT /api/orders/:id/status
// @access  Admin
const updateOrderStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid order ID." });
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        message: `Invalid status. Allowed values: ${ALLOWED_STATUSES.join(", ")}.`,
      });
    }

    const order = await Order.findById(id).populate("user", "name email");
    if (!order) {
      return res.status(404).json({ message: "Order not found." });
    }

    if (order.status === "Cancelled" && status !== "Cancelled") {
      return res.status(400).json({ message: "Cancelled orders cannot be reopened." });
    }

    // Restore inventory once when transitioning an active order to Cancelled
    if (order.status !== "Cancelled" && status === "Cancelled") {
      await rollbackStock(order.items);
    }

    order.status = status;
    await order.save();

    return res.status(200).json({
      message: "Order status updated successfully.",
      order,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update order status.", error: error.message });
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  updateOrderStatus,
};
