const mongoose = require("mongoose");

module.exports = async function connectDB() {
  mongoose.set("strictQuery", true);
  try {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};
