const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    contactNo: { type: String, trim: true, maxlength: 20 },
    role: {
      type: String,
      enum: ["ROLE_STUDENT", "ROLE_WARDEN", "ROLE_STAFF"],
      default: "ROLE_STUDENT",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);