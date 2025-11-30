const express = require("express");
const router = express.Router();
const csurf = require("csurf");

// Import custom middleware
const authGuard = require("../middleware/authGuard");
const upload = require("../middleware/upload");

// Import controllers
const authController = require("../controllers/auth.controller");

const csrfProtection = csurf();

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /profile - View Own Profile                                         │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard (#4) - Requires user to be logged in                      │
// │   - Controller - Renders own profile                                    │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/", authGuard, authController.viewOwnProfile);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /profile/picture - Update Profile Picture                          │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard (#4) - Requires user to be logged in                      │
// │   - upload - Handles profile picture upload                             │
// │   - csrfProtection - CSRF protection after multer                       │
// │   - Controller - Updates user's profile picture                         │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/picture", authGuard, upload.single('profilePicture'), csrfProtection, authController.updateProfilePicture);

module.exports = router;

