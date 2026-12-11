const mongoose = require("mongoose");

const visitorPassSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    visitorName: { type: String, required: true, trim: true, maxlength: 300 },
    relation: { type: String, required: true, trim: true, maxlength: 300 },
    phone: { type: String, required: true, trim: true, maxlength: 300 },
    visitDate: { type: String, required: true, trim: true, maxlength: 300 },
    visitTime: { type: String, required: true, trim: true, maxlength: 300 },
    reason: { type: String, required: true, trim: true, maxlength: 300 },
    passCode: { type: String, required: true },
    status: {
      type: String,
      enum: ["APPROVED", "PENDING", "REJECTED", "EXPIRED"],
      default: "APPROVED",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("VisitorPass", visitorPassSchema);
