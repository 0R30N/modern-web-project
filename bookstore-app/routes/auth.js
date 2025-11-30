const express = require("express");
const router = express.Router();

// Import custom middleware
const authGuard = require("../middleware/authGuard");
const validate = require("../middleware/validate");
const { authLimiter } = require("../middleware/rateLimit");
const upload = require("../middleware/upload");
const csurf = require("csurf");

// Import controllers
const authController = require("../controllers/auth.controller");

// Import validators
const { register, login } = require("../validators/auth.validator");

const csrfProtection = csurf();

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /register - Show Registration Form                                  │
// │                                                                         │
// │ Middleware:                                                             │
// │   - Controller - Renders registration form                              │
// └─────────────────────────────────────────────────────────────────────────┘
router
  .route("/register")
  .get(authController.showRegisterForm)
  .post(
    authLimiter,                      // #3: Rate limiting
    upload.single('profilePicture'),  // Handle profile picture upload
    csrfProtection,                    // CSRF protection after multer
    validate(register),               // #10: Form validation
    authController.register
  );

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /login - Show Login Form                                            │
// │ POST /login - Authenticate User                                         │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authLimiter (#3) - Rate limiting (5 attempts/15 min)                │
// │   - validate() (#10) - Validates login form fields                      │
// │   - Controller - Handles authentication logic                           │
// └─────────────────────────────────────────────────────────────────────────┘
router
  .route("/login")
  .get(authController.showLoginForm)
  .post(
    authLimiter,                      // Rate limiting
    csrfProtection,                   // CSRF protection
    validate(login),                  // Form validation
    authController.login
  );

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /logout - Logout User                                              │
// │                                                                         │
// │ Middleware:                                                             │
// │   - csrfProtection - CSRF protection                                    │
// │   - Controller: Handles logout logic                                    │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/logout", csrfProtection, authController.logout);

module.exports = router;

