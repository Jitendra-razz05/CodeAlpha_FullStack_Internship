const mongoose = require("mongoose");
const User = require("../models/User");
const Product = require("../models/Product");

const buildCartResponse = (cartItems) => {
  const validItems = cartItems.filter((item) => item.product !== null);
  const items = validItems.map((item) => ({
    product: {
      _id: item.product._id,
      name: item.product.name,
      price: item.product.price,
      image: item.product.image,
      category: item.product.category,
      stock: item.product.stock,
    },
    quantity: item.quantity,
    subtotal: Number((item.product.price * item.quantity).toFixed(2)),
  }));

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = Number(items.reduce((sum, item) => sum + item.subtotal, 0).toFixed(2));

  return { items, totalItems, totalPrice };
};

// @desc    Get current user's cart
// @route   GET /api/cart
// @access  Private
const getCart = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("cart.product");
    if (!user) {
      return res.status(404).json({ message: "User not found." });
    }

    // Remove stale references to deleted products
    const originalLength = user.cart.length;
    user.cart = user.cart.filter((item) => item.product !== null);
    if (user.cart.length !== originalLength) {
      await user.save();
    }

    return res.status(200).json(buildCartResponse(user.cart));
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch cart.", error: error.message });
  }
};

// @desc    Add product to cart
// @route   POST /api/cart
// @access  Private
const addToCart = async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Valid productId is required." });
    }

    const qty = Math.floor(Number(quantity));
    if (Number.isNaN(qty) || qty < 1) {
      return res.status(400).json({ message: "Quantity must be at least 1." });
    }

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    if (product.stock < 1) {
      return res.status(400).json({ message: "This product is currently out of stock." });
    }

    const user = await User.findById(req.user._id);
    const existingItem = user.cart.find((item) => item.product.toString() === productId);

    if (existingItem) {
      const nextQty = existingItem.quantity + qty;
      if (nextQty > product.stock) {
        return res.status(400).json({ message: `Only ${product.stock} unit(s) available in stock.` });
      }
      existingItem.quantity = nextQty;
    } else {
      if (qty > product.stock) {
        return res.status(400).json({ message: `Only ${product.stock} unit(s) available in stock.` });
      }
      user.cart.push({ product: product._id, quantity: qty });
    }

    await user.save();
    await user.populate("cart.product");

    return res.status(200).json({
      message: "Product added to cart.",
      ...buildCartResponse(user.cart),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to add product to cart.", error: error.message });
  }
};

// @desc    Update cart item quantity
// @route   PUT /api/cart/:productId
// @access  Private
const updateCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    const { quantity } = req.body;

    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const qty = Math.floor(Number(quantity));
    if (Number.isNaN(qty)) {
      return res.status(400).json({ message: "Valid quantity is required." });
    }

    const user = await User.findById(req.user._id);
    const itemIndex = user.cart.findIndex((item) => item.product.toString() === productId);

    if (itemIndex === -1) {
      return res.status(404).json({ message: "Item not found in cart." });
    }

    if (qty <= 0) {
      user.cart.splice(itemIndex, 1);
    } else {
      const product = await Product.findById(productId);
      if (!product) {
        user.cart.splice(itemIndex, 1);
        await user.save();
        return res.status(404).json({ message: "Product no longer exists." });
      }
      if (qty > product.stock) {
        return res.status(400).json({ message: `Only ${product.stock} unit(s) available in stock.` });
      }
      user.cart[itemIndex].quantity = qty;
    }

    await user.save();
    await user.populate("cart.product");

    return res.status(200).json({
      message: "Cart updated.",
      ...buildCartResponse(user.cart),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update cart.", error: error.message });
  }
};

// @desc    Remove single item from cart
// @route   DELETE /api/cart/:productId
// @access  Private
const removeCartItem = async (req, res) => {
  try {
    const { productId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const user = await User.findById(req.user._id);
    user.cart = user.cart.filter((item) => item.product.toString() !== productId);
    await user.save();
    await user.populate("cart.product");

    return res.status(200).json({
      message: "Item removed from cart.",
      ...buildCartResponse(user.cart),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to remove item from cart.", error: error.message });
  }
};

// @desc    Clear cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    user.cart = [];
    await user.save();

    return res.status(200).json({
      message: "Cart cleared.",
      items: [],
      totalItems: 0,
      totalPrice: 0,
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to clear cart.", error: error.message });
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
