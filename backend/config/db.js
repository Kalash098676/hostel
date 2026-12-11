const mongoose = require("mongoose");

mongoose.connection.on("error", (err) => {
  console.error("❌ MongoDB Error:", err);
});

mongoose.connection.on("disconnected", () => {
  console.warn("⚠️  MongoDB disconnected");
});

const connectDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error("MONGO_URI is missing in .env");
    process.exit(1);
  }

  try {
    // The URI has no database name in its path, so without dbName Mongo
    // would silently write everything to the default "test" database.
    await mongoose.connect(process.env.MONGO_URI, {
      dbName: process.env.DB_NAME || "uninest",
      serverSelectionTimeoutMS: 10000,
    });
    console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;
