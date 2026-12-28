const mongoose = require("mongoose");

const connectDB = async () => {
  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri || mongoUri.includes("<username>") || mongoUri.includes("<password>")) {
    throw new Error(
      "MONGO_URI is missing or still contains placeholder values. Set a valid MongoDB Atlas connection string in backend/.env"
    );
  }

  const conn = await mongoose.connect(mongoUri);
  console.log(`MongoDB connected: ${conn.connection.host} (DB: ${conn.connection.name})`);
};

module.exports = connectDB;
