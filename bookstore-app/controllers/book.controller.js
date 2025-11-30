// ┌─────────────────────────────────────────────────────────────────────────┐
// │ BOOK CONTROLLER - Handles all book-related business logic              │
// │                                                                          │
// │ Purpose: Separates business logic from routing                         │
// │ Contains: Create, Read, Update, Delete operations for books            │
// └─────────────────────────────────────────────────────────────────────────┘

const path = require("path");
const fs = require("fs");
const Book = require("../models/book");

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Helper function to delete book cover image file                         │
// │ Deletes the image file associated with a book if it exists              │
// └─────────────────────────────────────────────────────────────────────────┘
async function deleteBookImage(coverImagePath) {
  if (!coverImagePath) return; // No image to delete
  
  try {
    // coverImagePath is like "/uploads/filename.jpg"
    // Need to convert to "public/uploads/filename.jpg"
    const filePath = path.join(__dirname, '../public', coverImagePath);
    
    // Check if file exists before trying to delete
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      console.log('Deleted image file:', filePath);
    } else {
      console.log('Image file not found (may have been already deleted):', filePath);
    }
  } catch (error) {
    // Log error but don't throw - we don't want to prevent book deletion if file deletion fails
    console.error('Error deleting image file:', error);
  }
}

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /books/add - Show Add Book Form                                    │
// └─────────────────────────────────────────────────────────────────────────┘
exports.showAddBookForm = (req, res) => {
  console.log('GET /books/add route hit');
  res.render("add_book", {
    errors: [],
  });
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books/add - Create New Book                                       │
// └─────────────────────────────────────────────────────────────────────────┘
exports.createBook = async (req, res, next) => {
  // Handle multer errors (file too large, etc.) - multer passes errors via next(err)
  // Check if there was a multer error by looking for error in request
  if (req.multerError) {
    return res.status(400).render('add_book', {
      errors: [{ msg: req.multerError }],
      form: req.body,
    });
  }
  // Handle multer file validation errors (wrong file type)
  if (req.fileValidationError) {
    return res.status(400).render('add_book', {
      errors: [{ msg: req.fileValidationError }],
      form: req.body,
    });
  }

  // Check for validation errors
  if (req.validationErrors && req.validationErrors.length > 0) {
    return res.status(400).render('add_book', {
      errors: req.validationErrors,
      form: req.body,
    });
  }

  try {
    // Get uploaded file path if file was uploaded
    const coverImagePath = req.file ? '/uploads/' + req.file.filename : req.body.coverImagePath || undefined;

    // Create a new Book document
    // Handle genre as array (from checkboxes)
    const genreArray = Array.isArray(req.body.genre) ? req.body.genre : (req.body.genre ? [req.body.genre] : []);

    const book = new Book({
      title: req.body.title,
      author: req.body.author,
      genre: genreArray.length > 0 ? genreArray : undefined,
      bookLanguage: req.body.language || undefined,
      condition: req.body.condition,
      description: req.body.description || undefined,
      coverImagePath: coverImagePath,
      user: req.user._id, // Set user to logged-in user
      city: req.body.city || undefined,
      postalCode: req.body.postalCode || undefined,
      // status defaults to "available" in the schema
    });

    const savedBook = await book.save();
    console.log('Book saved successfully:', savedBook._id);
    res.redirect('/books/' + savedBook._id); // Redirect to book detail page
  } catch (err) {
    console.error('Error saving book:', err);
    return next(err); // Pass to error handler
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /book/:id - Get Single Book                                         │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getBook = async (req, res) => {
  try {
    const book = await Book.findById(req.params.id).populate('user', 'name _id').lean();
    if (!book) return res.status(404).send('Book not found');
    
    // Check if book has active trade (for display purposes)
    const Trade = require('../models/trade');
    const activeTrade = await Trade.findOne({
      book: book._id,
      status: { $in: ['requested', 'accepted', 'shipped'] }
    }).populate('requester', 'name').lean();
    
    res.render("book", { 
      book,
      activeTrade: activeTrade || null
    });
  } catch (err) {
    console.error(err);
    res.status(500).send('Database error');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ DELETE /book/:id - Delete Book (AJAX)                                   │
// └─────────────────────────────────────────────────────────────────────────┘
exports.deleteBook = async (req, res) => {
  try {
    // req.book is already set by ownerGuard middleware with the full book document
    const book = req.book;
    if (!book) {
      // Check if it's an AJAX request
      if (req.xhr || req.headers.accept && req.headers.accept.indexOf('json') > -1) {
        return res.status(404).json({ success: false, message: 'Book not found' });
      }
      return res.status(404).send('Book not found');
    }
    
    // Delete the associated image file if it exists
    if (book.coverImagePath) {
      await deleteBookImage(book.coverImagePath);
    }
    
    // Now delete the book from the database
    const result = await Book.deleteOne({ _id: req.params.id });
    if (result.deletedCount === 0) {
      // Check if it's an AJAX request
      if (req.xhr || req.headers.accept && req.headers.accept.indexOf('json') > -1) {
        return res.status(404).json({ success: false, message: 'Book not found' });
      }
      return res.status(404).send('Book not found');
    }
    // Return JSON for AJAX requests, redirect for form submissions
    if (req.xhr || req.headers.accept && req.headers.accept.indexOf('json') > -1) {
      return res.json({ success: true, message: 'Book deleted successfully' });
    }
    res.redirect('/'); // Redirect to homepage after deletion
  } catch (e) {
    console.error(e);
    // Check if it's an AJAX request
    if (req.xhr || req.headers.accept && req.headers.accept.indexOf('json') > -1) {
      return res.status(500).json({ success: false, message: 'Delete failed' });
    }
    res.status(500).send('Delete failed');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /book/:id/delete - Delete Book (Form Submission)                   │
// └─────────────────────────────────────────────────────────────────────────┘
exports.deleteBookPost = async (req, res) => {
  try {
    console.log('POST /book/:id/delete route hit - Book ID:', req.params.id);
    console.log('User ID:', req.user._id);
    
    // req.book is already set by ownerGuard middleware
    const book = req.book;
    
    // Delete the associated image file if it exists
    if (book.coverImagePath) {
      await deleteBookImage(book.coverImagePath);
    }
    
    // Now delete the book from the database
    const result = await Book.deleteOne({ _id: req.params.id });
    console.log('Delete result:', result);
    if (result.deletedCount === 0) {
      return res.status(404).send('Book not found');
    }
    res.redirect('/'); // Redirect to homepage after deletion
  } catch (e) {
    console.error('Delete error:', e);
    res.status(500).send('Delete failed');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /book/edit/:id - Show Edit Book Form                                │
// └─────────────────────────────────────────────────────────────────────────┘
exports.showEditBookForm = async (req, res) => {
  // req.book is already set by ownerGuard middleware
  const book = await Book.findById(req.params.id).lean();
  res.render("edit_book", {
    book: book,
    errors: [],
  });
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /book/edit/:id - Update Book                                       │
// └─────────────────────────────────────────────────────────────────────────┘
exports.updateBook = async (req, res, next) => {
  // Handle multer errors (file too large, etc.)
  if (req.multerError) {
    const book = await Book.findById(req.params.id).lean();
    return res.status(400).render('edit_book', {
      book,
      errors: [{ msg: req.multerError }],
      form: req.body,
    });
  }
  // Handle multer file validation errors (wrong file type)
  if (req.fileValidationError) {
    const book = await Book.findById(req.params.id).lean();
    return res.status(400).render('edit_book', {
      book,
      errors: [{ msg: req.fileValidationError }],
      form: req.body,
    });
  }
  const id = req.params.id;

  // Check for validation errors
  if (req.validationErrors && req.validationErrors.length > 0) {
    // Rebuild "book" object to refill the form on error
    const book = await Book.findById(id).lean();
    return res.status(400).render('edit_book', {
      book,
      errors: req.validationErrors,
      form: req.body,
    });
  }

  try {
    // Get uploaded file path if file was uploaded, otherwise keep existing
    const coverImagePath = req.file ? '/uploads/' + req.file.filename : req.body.coverImagePath || undefined;

    // Handle genre as array (from checkboxes)
    const genreArray = Array.isArray(req.body.genre) ? req.body.genre : (req.body.genre ? [req.body.genre] : []);

    const update = {
      title: req.body.title,
      author: req.body.author,
      genre: genreArray.length > 0 ? genreArray : undefined,
      bookLanguage: req.body.language || undefined,
      condition: req.body.condition,
      description: req.body.description || undefined,
      coverImagePath: coverImagePath,
      city: req.body.city || undefined,
      postalCode: req.body.postalCode || undefined,
    };
    await Book.updateOne({ _id: id }, update);
    res.redirect('/books/' + id);
  } catch (e) {
    console.error(e);
    return next(e); // Pass to error handler
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /books/:id/status - Update Book Status                             │
// └─────────────────────────────────────────────────────────────────────────┘
exports.updateBookStatus = async (req, res) => {
  try {
    const book = req.book; // From ownerGuard
    if (!book) {
      return res.status(404).send('Book not found');
    }

    // Check for validation errors
    if (req.validationErrors && req.validationErrors.length > 0) {
      // Re-fetch book with active trade for rendering
      const Trade = require('../models/trade');
      const activeTrade = await Trade.findOne({
        book: book._id,
        status: { $in: ['requested', 'accepted', 'shipped'] }
      }).populate('requester', 'name').lean();
      
      return res.status(400).render('book', {
        book: await Book.findById(req.params.id).populate('user', 'name _id').lean(),
        activeTrade: activeTrade || null,
        errors: req.validationErrors
      });
    }

    const { status } = req.body;

    // Update book status
    book.status = status;
    await book.save();

    res.redirect('/books/' + book._id);
  } catch (err) {
    console.error('Error updating book status:', err);
    res.status(500).send('Error updating book status');
  }
};

