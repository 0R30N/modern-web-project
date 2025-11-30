let mongoose = require('mongoose');

let bookSchema = mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true,
  },

  author: {
    type: String,
    required: true,
    trim: true,
  },

  genre: {
    type: [String],
    default: [],
  },

  bookLanguage: {
    type: String,
    trim: true,
  },

  condition: {
    type: String,
    enum: ["new", "like-new", "good", "fair"],
    default: "good",
  },

  description: {
    type: String,
    maxlength: 1000,
    trim: true,
  },

  coverImagePath: {
    type: String,
    trim: true,
  },

  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  city: {
    type: String,
    trim: true,
  },

  postalCode: {
    type: String,
    trim: true,
  },

  status: {
    type: String,
    enum: ["available", "reserved", "traded"],
    default: "available",
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// INDEXES
bookSchema.index({ title: "text", author: "text" }, { default_language: "english" });

// HOOKS
bookSchema.pre('remove', async function (next) {
  const Trade = mongoose.model('Trade');

  const activeTrade = await Trade.findOne({
    book: this._id,
    status: { $in: ["requested", "accepted"] }
  });

  if (activeTrade) {
    return next(new Error("Cannot delete book with an active trade."));
  }

  next();
});

module.exports = mongoose.model('Book', bookSchema);
