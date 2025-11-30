// ┌─────────────────────────────────────────────────────────────────────────┐
// │ TRADE VALIDATOR - Validation schemas for trade routes                   │
// │                                                                         │
// │ Purpose: Centralizes validation rules for trade operations              │
// │          to ensure consistency and data integrity                       │
// └─────────────────────────────────────────────────────────────────────────┘

const { check } = require('express-validator');
const mongoose = require('mongoose');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Create Trade Request Validation Schema                                  │
// │ Validates: bookId and requesterBookId are valid ObjectIds               │
// └─────────────────────────────────────────────────────────────────────────┘
exports.createTrade = [
  check('bookId', 'Book ID is required').notEmpty(),
  check('bookId', 'Invalid book ID format').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid book ID format');
    }
    return true;
  }),
  check('requesterBookId', 'You must select a book to trade').notEmpty(),
  check('requesterBookId', 'Invalid requester book ID format').custom((value) => {
    if (!mongoose.Types.ObjectId.isValid(value)) {
      throw new Error('Invalid requester book ID format');
    }
    return true;
  }),
];

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Ship Trade Validation Schema                                            │
// │ Validates: trackingNumber and carrier are required when shipping        │
// └─────────────────────────────────────────────────────────────────────────┘
exports.shipTrade = [
  check('trackingNumber', 'Tracking number is required').notEmpty(),
  check('trackingNumber', 'Tracking number must be a string').isString(),
  check('carrier', 'Carrier is required').notEmpty(),
  check('carrier', 'Carrier must be a string').isString(),
];

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Update Trade Status Validation Schema                                   │
// │ Validates: status is one of the allowed values                          │
// └─────────────────────────────────────────────────────────────────────────┘
exports.updateTradeStatus = [
  check('status', 'Status is required').notEmpty(),
  check('status', 'Invalid status').isIn(['requested', 'accepted', 'shipped', 'received', 'canceled']),
];

