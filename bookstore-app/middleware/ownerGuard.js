// ┌─────────────────────────────────────────────────────────────────────────┐
// │ OWNERGUARD MIDDLEWARE - Ownership Verification                          │
// │                                                                         │
// │ Purpose: Ensures user owns the resource before allowing modification    │
// │          (edit, update, delete operations)                              │
// │                                                                         │
// │ Usage: Add as middleware to routes that modify books:                   │
// │        router.post('/edit/:id', authGuard, ownerGuard, handler)         │
// │                                                                         │
// │ Behavior:                                                               │
// │   1. Checks if user is logged in (returns 401 if not)                   │
// │   2. Finds book by ID from req.params.id                                │
// │   3. Verifies book.user matches req.user._id                            │
// │   4. If ownership verified: attaches book to req.book and continues     │
// │   5. If NOT owner: returns 403 Forbidden                                │
// │                                                                         │
// │ Note: Must be used AFTER authGuard (user must be logged in first)       │
// │       Sets req.book for use in route handler                            │
// └─────────────────────────────────────────────────────────────────────────┘
const Book = require('../models/book');

module.exports = async function ownerGuard(req, res, next) {
  try {
    // Check if user is logged in
    if (!req.user) {
      return res.status(401).send('You must be logged in');
    }

    // Get book ID from params
    const bookId = req.params.id;
    if (!bookId) {
      return res.status(400).send('Book ID required');
    }

    // Find the book
    const book = await Book.findById(bookId);
    if (!book) {
      return res.status(404).send('Book not found');
    }

    // Check ownership
    if (book.user.toString() !== req.user._id.toString()) {
      return res.status(403).send('You can only modify your own books');
    }

    // Attach book to request for use in route handlers
    req.book = book;
    next();
  } catch (err) {
    console.error('ownerGuard error:', err);
    res.status(500).send('Error checking ownership');
  }
};

