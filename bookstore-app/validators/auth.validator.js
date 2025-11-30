// ┌─────────────────────────────────────────────────────────────────────────┐
// │ AUTH VALIDATOR - Validation schemas for authentication routes           │
// │                                                                         │
// │ Purpose: Centralizes validation rules for user registration and login   │
// │          to ensure consistency and reusability                          │
// └─────────────────────────────────────────────────────────────────────────┘

const { check } = require('express-validator');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Registration Validation Schema                                          │
// │ Validates: name, email, password, confirm_password                      │
// └─────────────────────────────────────────────────────────────────────────┘
exports.register = [
  check("name", "Name is required").notEmpty(),
  check("email", "Email is required").notEmpty(),
  check("email", "Email is invalid").isEmail(),
  check("password", "Password is required").notEmpty(),
  check("confirm_password", "Confirm password is required").notEmpty(),
  check("confirm_password", "Password and confirm password do not match")
    .custom((value, { req }) => value === req.body.password),
];

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Login Validation Schema                                                 │
// │ Validates: email, password                                              │
// └─────────────────────────────────────────────────────────────────────────┘
exports.login = [
  check("email", "Email is required").notEmpty(),
  check("email", "Email is invalid").isEmail(),
  check("password", "Password is required").notEmpty(),
];

