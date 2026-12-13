const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event reference is required'],
    },
    eventSnapshot: {
      eventCode: { type: String },
      name: { type: String },
      venue: { type: String },
      category: { type: String },
      dateTime: { type: Date },
    },
    tickets: {
      type: Number,
      required: [true, 'Ticket quantity is required'],
      min: [1, 'At least 1 ticket must be booked'],
      validate: {
        validator: Number.isInteger,
        message: 'Tickets must be a whole number',
      },
    },
    unitPrice: {
      type: Number,
      required: [true, 'Unit price snapshot is required'],
      min: [0, 'Unit price cannot be negative'],
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Total price cannot be negative'],
    },
    status: {
      type: String,
      enum: {
        values: ['confirmed', 'cancelled'],
        message: 'Status must be confirmed or cancelled',
      },
      default: 'confirmed',
    },
    cancellationReason: {
      type: String,
      enum: ['user_cancelled', 'event_deleted'],
    },
    refundStatus: {
      type: String,
      enum: ['none', 'processing'],
      default: 'none',
    },
    notificationMessage: {
      type: String,
      default: '',
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
    cancelledAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, bookedAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
