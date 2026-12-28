const mongoose = require("mongoose");
const Product = require("../models/Product");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const isValidHttpUrl = (value) => {
  if (!value) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
};

// @desc    Get all products (with optional search and category filters)
// @route   GET /api/products
// @access  Public
const getProducts = async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = {};

    if (search && String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), "i");
      filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
    }

    if (category && String(category).trim() && String(category).toLowerCase() !== "all") {
      filter.category = new RegExp(`^${escapeRegex(String(category).trim())}$`, "i");
    }

    const [products, categories] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }),
      Product.distinct("category"),
    ]);

    return res.status(200).json({
      products,
      categories: (categories || []).filter(Boolean).sort((a, b) => a.localeCompare(b)),
    });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch products.", error: error.message });
  }
};

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    return res.status(200).json({ product });
  } catch (error) {
    return res.status(500).json({ message: "Failed to fetch product.", error: error.message });
  }
};

// @desc    Create a new product
// @route   POST /api/products
// @access  Admin
const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, image, stock } = req.body;

    if (!name || !String(name).trim() || !description || !String(description).trim() || price === undefined || price === null) {
      return res.status(400).json({ message: "Name, description, and price are required." });
    }

    const numericPrice = Number(price);
    const numericStock = stock !== undefined ? Number(stock) : 10;

    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      return res.status(400).json({ message: "Price must be a valid non-negative number." });
    }

    if (Number.isNaN(numericStock) || numericStock < 0) {
      return res.status(400).json({ message: "Stock must be a valid non-negative number." });
    }

    const cleanImage = image ? String(image).trim() : "";
    if (!isValidHttpUrl(cleanImage)) {
      return res.status(400).json({ message: "Image must be a valid http:// or https:// URL." });
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(numericPrice.toFixed(2)),
      category: category && String(category).trim() ? String(category).trim() : "General",
      image: cleanImage,
      stock: Math.floor(numericStock),
      createdBy: req.user._id,
    });

    return res.status(201).json({ message: "Product created successfully.", product });
  } catch (error) {
    return res.status(500).json({ message: "Failed to create product.", error: error.message });
  }
};

// @desc    Update a product
// @route   PUT /api/products/:id
// @access  Admin
const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const product = await Product.findById(id);
    if (!product) {
      return res.status(404).json({ message: "Product not found." });
    }

    const { name, description, price, category, image, stock } = req.body;

    if (name !== undefined) {
      if (!String(name).trim()) return res.status(400).json({ message: "Name cannot be empty." });
      product.name = String(name).trim();
    }
    if (description !== undefined) {
      if (!String(description).trim()) return res.status(400).json({ message: "Description cannot be empty." });
      product.description = String(description).trim();
    }
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (Number.isNaN(numericPrice) || numericPrice < 0) {
        return res.status(400).json({ message: "Price must be a valid non-negative number." });
      }
      product.price = Number(numericPrice.toFixed(2));
    }
    if (category !== undefined) {
      product.category = String(category).trim() || "General";
    }
    if (image !== undefined) {
      const cleanImage = String(image).trim();
      if (!isValidHttpUrl(cleanImage)) {
        return res.status(400).json({ message: "Image must be a valid http:// or https:// URL." });
      }
      product.image = cleanImage;
    }
    if (stock !== undefined) {
      const numericStock = Number(stock);
      if (Number.isNaN(numericStock) || numericStock < 0) {
        return res.status(400).json({ message: "Stock must be a valid non-negative number." });
      }
      product.stock = Math.floor(numericStock);
    }

    const updated = await product.save();
    return res.status(200).json({ message: "Product updated successfully.", product: updated });
  } catch (error) {
    return res.status(500).json({ message: "Failed to update product.", error: error.message });
  }
};

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Admin
const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid product ID." });
    }

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ message: "Product not found." });
    }

    return res.status(200).json({ message: "Product deleted successfully." });
  } catch (error) {
    return res.status(500).json({ message: "Failed to delete product.", error: error.message });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
