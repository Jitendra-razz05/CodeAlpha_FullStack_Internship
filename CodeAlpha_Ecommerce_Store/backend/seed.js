require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Product = require("./models/Product");

const sampleProducts = [
  {
    name: "Wireless Noise-Canceling Headphones",
    description: "Over-ear Bluetooth headphones with crisp audio, 30-hour battery life, and cushioned ear cups for daily comfort.",
    price: 79.99,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80",
    stock: 25,
  },
  {
    name: "Minimalist Leather Backpack",
    description: "Water-resistant urban backpack with padded 15-inch laptop compartment and organized front pockets.",
    price: 54.5,
    category: "Accessories",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80",
    stock: 18,
  },
  {
    name: "Mechanical Gaming Keyboard",
    description: "Compact 75% mechanical keyboard with tactile switches, aluminum frame, and warm white backlight.",
    price: 89.0,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80",
    stock: 15,
  },
  {
    name: "Ceramic Pour-Over Coffee Set",
    description: "Handcrafted matte ceramic dripper and matching carafe for smooth, clean morning coffee brewing.",
    price: 34.99,
    category: "Home & Kitchen",
    image: "https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?auto=format&fit=crop&w=800&q=80",
    stock: 30,
  },
  {
    name: "Classic Running Sneakers",
    description: "Lightweight breathable mesh sneakers designed for all-day walking, training, and casual wear.",
    price: 64.99,
    category: "Fashion",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80",
    stock: 20,
  },
  {
    name: "Smart Fitness Watch",
    description: "Track heart rate, steps, sleep, and workout sessions with a bright AMOLED display and 7-day battery.",
    price: 99.99,
    category: "Electronics",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80",
    stock: 12,
  },
  
];

const seedDatabase = async () => {
  try {
    await connectDB();

    const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@codealpha-store.com";
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "Admin@123";

    let admin = await User.findOne({ email: adminEmail });
    if (!admin) {
      admin = await User.create({
        name: "Store Admin",
        email: adminEmail,
        password: adminPassword,
        role: "admin",
      });
      console.log(`Seeded admin account: ${adminEmail}`);
    } else {
      console.log(`Admin account already exists: ${adminEmail}`);
    }

    const existingCount = await Product.countDocuments();
    if (existingCount === 0) {
      const productsWithCreator = sampleProducts.map((p) => ({
        ...p,
        createdBy: admin._id,
      }));
      await Product.insertMany(productsWithCreator);
      console.log(`Inserted ${sampleProducts.length} sample products.`);
    } else {
      console.log(`Products already exist (${existingCount} found). Skipping product seed.`);
    }

    await mongoose.connection.close();
    console.log("Seeding complete.");
  } catch (error) {
    console.error("Seed error:", error.message);
    process.exit(1);
  }
};

seedDatabase();
