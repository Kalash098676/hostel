const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
  {
    message: { type: String, required: true, trim: true, maxlength: 1000 },
    type: {
      type: String,
      // NEW_* and SOS are internal alerts for wardens; the rest are announcements students can see.
      enum: ["NEW_STUDENT", "NEW_COMPLAINT", "NEW_FEEDBACK", "SOS", "GENERAL", "MAINTENANCE", "ROOMMATE", "ALERT"],
      default: "GENERAL",
    },
    unread: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Notification", notificationSchema);