// ┌─────────────────────────────────────────────────────────────────────────┐
// │ BOOK VALIDATOR - Validation schemas for book routes                     │
// │                                                                         │
// │ Purpose: Centralizes validation rules for book creation and updates     │
// │          to ensure consistency and reusability                          │
// └─────────────────────────────────────────────────────────────────────────┘

const { check } = require('express-validator');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Book Creation/Update Validation Schema                                  │
// │ Validates: title, author, condition                                     │
// │ Note: Used for both create and update operations                        │
// └─────────────────────────────────────────────────────────────────────────┘
exports.bookValidation = [
  check('title', 'Title is required').notEmpty(),
  check('author', 'Author is required').notEmpty(),
  check('condition', 'Condition is required').notEmpty(),
];

// Alias for backward compatibility and clarity
exports.createBook = exports.bookValidation;
exports.updateBook = exports.bookValidation;

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Book Status Update Validation Schema                                    │
// │ Validates: status must be one of the allowed values                     │
// └─────────────────────────────────────────────────────────────────────────┘
exports.updateStatus = [
  check('status', 'Status is required').notEmpty(),
  check('status', 'Invalid status').isIn(['available', 'reserved', 'traded']),
];

