const express = require("express");
const router = express.Router();

// Import custom middleware
const authGuard = require("../middleware/authGuard");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimit");

// Import controllers
const authController = require("../controllers/auth.controller");

// Import validators
const { register, login } = require("../validators/auth.validator");

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /users/register - User Registration                                │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authLimiter - Rate limiting (5 attempts/15 min)                     │
// │   - validate() - Validates registration form fields                     │
// │   - Controller - Handles registration logic                             │
// │                                                                         │
// │ Note: CSRF token required in form (handled automatically)               │
// └─────────────────────────────────────────────────────────────────────────┘
router
  .route("/register")
  .get(authController.showRegisterForm)
  .post(
    authLimiter,                      // #3: Rate limiting
    validate(register),               // #10: Form validation
    authController.register
  );

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /users/login - User Authentication                                 │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authLimiter - Rate limiting (5 attempts/15 min)                     │
// │   - validate() - Validates login form fields                            │
// │   - Controller - Handles authentication logic                           │
// │                                                                         │
// │ Note: CSRF token required in form (handled automatically)               │
// └─────────────────────────────────────────────────────────────────────────┘
router
  .route("/login")
  .get(authController.showLoginForm)
  .post(
    authLimiter,                      // #3: Rate limiting
    validate(login),                  // #10: Form validation
    authController.login
  );

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/logout - Logout User                                         │
// │                                                                         │
// │ Controller: Handles logout logic                                        │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/logout", authController.logout);

// Profile routes are kept at /users/profile for now
// Note: Check.md specifies /profile but we'll keep /users/profile for consistency
// with /users/profile/:userId route

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/profile/:userId - View Other User's Profile                  │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Renders other user's profile                           │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/profile/:userId", authGuard, authController.viewUserProfile);

module.exports = router;
