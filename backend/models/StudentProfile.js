const mongoose = require("mongoose");

const studentProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    branch: { type: String, trim: true, maxlength: 80 },
    year: { type: Number, min: [1, "Year must be between 1 and 4"], max: [4, "Year must be between 1 and 4"] },
    gender: { type: String, enum: ["MALE", "FEMALE", "OTHER"] },
    hostelType: { type: String, enum: ["BOYS_HOSTEL", "GIRLS_HOSTEL"] },
    roomId: { type: String, default: "Not Assigned", trim: true },
    parentContactNo: { type: String, trim: true, maxlength: 20 },
    profileComplete: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("StudentProfile", studentProfileSchema);