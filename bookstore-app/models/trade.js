// ┌─────────────────────────────────────────────────────────────────────────┐
// │ TRADE MODEL - Defines schema for book trading between users             │
// │                                                                         │
// │ Purpose: Tracks book exchange requests, status, and ownership transfer  │
// │ Fields: book, requester, responder, status, tracking info, timestamps   │
// └─────────────────────────────────────────────────────────────────────────┘

let mongoose = require('mongoose');

let tradeSchema = mongoose.Schema({
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: true,
  },

  requesterBook: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: false, // Optional to support old trades created before this field was added
  },

  requester: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  responder: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  status: {
    type: String,
    enum: ["requested", "accepted", "shipped", "received", "canceled"],
    default: "requested",
  },

  trackingNumber: {
    type: String,
    trim: true,
  },

  carrier: {
    type: String,
    trim: true,
  },

  requestedAt: {
    type: Date,
    default: Date.now,
  },

  acceptedAt: {
    type: Date,
  },

  shippedAt: {
    type: Date,
  },

  receivedAt: {
    type: Date,
  },

  canceledAt: {
    type: Date,
  },
});

// INDEXES
// Compound index for duplicate prevention: same requester + book + requesterBook + pending status
tradeSchema.index({ book: 1, requester: 1, requesterBook: 1, status: 1 });
// Index for efficient queries by responder
tradeSchema.index({ responder: 1, status: 1 });
// Index for efficient queries by requester
tradeSchema.index({ requester: 1, status: 1 });

module.exports = mongoose.model('Trade', tradeSchema);

