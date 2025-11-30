const express = require("express");
const router = express.Router();
const csurf = require("csurf");

// Import custom middleware
const authGuard = require("../middleware/authGuard");
const ownerGuard = require("../middleware/ownerGuard");
const validate = require("../middleware/validate");
const upload = require("../middleware/upload");
const { createLimiter } = require("../middleware/rateLimit");

// CSRF protection for file upload routes (after multer processes form)
const csrfProtection = csurf();

// Import controllers
const bookController = require("../controllers/book.controller");

// Import validators
const { createBook, updateBook, updateStatus } = require("../validators/book.validator");

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /book/:id/delete - Delete Book (direct POST route for forms)       │
// │                                                                         │
// │ Middleware Chain:                                                       │
// │   1. authGuard (#4) - Requires user to be logged in                     │
// │   2. ownerGuard (#5) - Verifies user owns the book                      │
// │   3. Controller - Deletes the book and its image file                   │
// │                                                                         │
// │ Note: This route MUST be defined BEFORE /:id to avoid route conflicts   │
// │ Note: CSRF is handled by global middleware in index.js                  │
// └─────────────────────────────────────────────────────────────────────────┘
router.post('/:id/delete', authGuard, ownerGuard, bookController.deleteBookPost);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /books/new - Show Add Book Form                                     │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard (#4) - Requires user to be logged in                      │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/new", authGuard, bookController.showAddBookForm);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books - Create New Book                                           │
// │                                                                         │
// │ Middleware Chain (in order):                                            │
// │   1. createLimiter (#3) - Rate limiting (10 requests/15 min)            │
// │   2. authGuard (#4) - Requires user to be logged in                     │
// │   3. upload.single() (#11) - Handles image file upload                  │
// │   4. csrfProtection (#1) - CSRF validation (after multer)               │
// │   5. validate() (#10) - Validates form fields                           │
// │   6. Controller - Processes the request                                 │
// └─────────────────────────────────────────────────────────────────────────┘
router.post(
  "/",
  createLimiter,                    // Rate limiting
  authGuard,                        // Authentication check
  // Multer middleware with error handling
  (req, res, next) => {
    upload.single('coverImage')(req, res, (err) => {
      if (err) {
        // Handle multer errors (file too large, etc.)
        if (err.code === 'LIMIT_FILE_SIZE') {
          req.multerError = 'File too large. Maximum size is 2MB.';
        } else {
          req.multerError = err.message || 'File upload error';
        }
      }
      next();
    });
  },
  csrfProtection,                   // CSRF validation (after multer parses form)
  validate(createBook),             // Form validation
  bookController.createBook
);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books/:id/status - Update Book Status                             │
// │                                                                         │
// │ Middleware Chain:                                                       │
// │   1. authGuard (#4) - Requires user to be logged in                     │
// │   2. ownerGuard (#5) - Verifies user owns the book                      │
// │   3. validate() (#10) - Validates status field                          │
// │   4. Controller - Updates book status                                   │
// │                                                                         │
// │ Note: This route MUST be defined BEFORE /:id to avoid route conflicts   │
// └─────────────────────────────────────────────────────────────────────────┘
router.post('/:id/status', authGuard, ownerGuard, validate(updateStatus), bookController.updateBookStatus);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books/:id/delete - Delete Book (direct POST route for forms)      │
// │                                                                         │
// │ Middleware Chain:                                                       │
// │   1. authGuard (#4) - Requires user to be logged in                     │
// │   2. ownerGuard (#5) - Verifies user owns the book                      │
// │   3. Controller - Deletes the book and its image file                   │
// │                                                                         │
// │ Note: This route MUST be defined BEFORE /:id to avoid route conflicts   │
// │ Note: CSRF is handled by global middleware in index.js                  │
// └─────────────────────────────────────────────────────────────────────────┘
router.post('/:id/delete', authGuard, ownerGuard, bookController.deleteBookPost);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /books/:id/edit - Show Edit Form                                    │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard (#4) - Requires login                                     │
// │   - ownerGuard (#5) - Verifies ownership                                │
// │   - Controller - Renders edit form                                      │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/:id/edit", authGuard, ownerGuard, bookController.showEditBookForm);

// Route that returns and deletes book based on id
router
  .route("/:id")
  // ┌───────────────────────────────────────────────────────────────────────┐
  // │ GET /books/:id - Get Single Book                                      │
  // │                                                                       │
  // │ Controller: Returns book details page                                 │
  // └───────────────────────────────────────────────────────────────────────┘
  .get(bookController.getBook)
  // ┌───────────────────────────────────────────────────────────────────────┐
  // │ DELETE /books/:id - Delete Book                                       │
  // │                                                                       │
  // │ Middleware Chain:                                                     │
  // │   1. authGuard (#4) - Requires user to be logged in                   │
  // │   2. ownerGuard (#5) - Verifies user owns the book                    │
  // │   3. Controller - Deletes the book and its image file                 │
  // │                                                                       │
  // │ Note: ownerGuard sets req.book for use in controller                  │
  // │ Note: Returns JSON for AJAX requests, redirects for form submissions  │
  // └───────────────────────────────────────────────────────────────────────┘
  .delete(authGuard, ownerGuard, bookController.deleteBook);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books/:id/edit - Update Book                                      │
// │                                                                         │
// │ Middleware Chain:                                                       │
// │   1. authGuard (#4) - Requires login                                    │
// │   2. ownerGuard (#5) - Verifies ownership                               │
// │   3. upload.single() (#11) - Handles image upload (optional)            │
// │   4. csrfProtection (#1) - CSRF validation (after multer)               │
// │   5. validate() (#10) - Validates form fields                           │
// │   6. Controller - Updates the book                                      │
// └─────────────────────────────────────────────────────────────────────────┘
router.post(
  "/:id/edit",
  authGuard,                        // Authentication check
  ownerGuard,                       // Ownership verification
  // Multer middleware with error handling
  (req, res, next) => {
    upload.single('coverImage')(req, res, (err) => {
      if (err) {
        // Handle multer errors (file too large, etc.)
        if (err.code === 'LIMIT_FILE_SIZE') {
          req.multerError = 'File too large. Maximum size is 2MB.';
        } else {
          req.multerError = err.message || 'File upload error';
      }
      }
      next();
    });
  },
  csrfProtection,                   // CSRF validation (after multer parses form)
  validate(updateBook),             // Form validation
  bookController.updateBook
);

module.exports = router;
