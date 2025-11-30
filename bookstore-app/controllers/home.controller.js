// ┌─────────────────────────────────────────────────────────────────────────┐
// │ HOME CONTROLLER - Handles homepage logic                                │
// │                                                                         │
// │ Purpose: Separates homepage business logic from routing                 │
// │ Contains: Homepage operations                                           │
// └─────────────────────────────────────────────────────────────────────────┘

const Book = require('../models/book');
const { getPagination, getPaginationUrl } = require('../utils/Pagination');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET / - Homepage (lists all books with pagination)                      │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getHomepage = async (req, res) => {
  try {
    // Get pagination parameters from query string
    const page = req.query.page || 1;
    const limit = req.query.limit || 4;
    
    // Get total count of books for pagination calculation
    const totalItems = await Book.countDocuments({});
    
    // Calculate pagination metadata
    const pagination = getPagination(page, limit, totalItems);
    
    // Fetch books with pagination (skip and limit)
    const books = await Book.find({})
      .sort({ createdAt: -1 }) // Newest first
      .skip(pagination.skip)
      .limit(pagination.itemsPerPage)
      .populate('user', 'name _id') // Populate user info for ownership checks
      .lean(); // .lean() -> plain objects for Pug
    
    // Generate pagination URLs
    const baseUrl = '/';
    pagination.firstPageUrl = getPaginationUrl(baseUrl, 1, pagination.itemsPerPage);
    pagination.lastPageUrl = getPaginationUrl(baseUrl, pagination.totalPages, pagination.itemsPerPage);
    pagination.nextPageUrl = pagination.hasNext ? getPaginationUrl(baseUrl, pagination.nextPage, pagination.itemsPerPage) : null;
    pagination.prevPageUrl = pagination.hasPrev ? getPaginationUrl(baseUrl, pagination.prevPage, pagination.itemsPerPage) : null;
    
    // Generate URLs for each page number
    pagination.pageUrls = pagination.pages.map(p => ({
      page: p,
      url: getPaginationUrl(baseUrl, p, pagination.itemsPerPage),
      isCurrent: p === pagination.currentPage
    }));
    
    res.render('index', { 
      title: 'Bookstore', 
      books,
      pagination 
    });
  } catch (err) {
    console.error('DB error:', err);
    res.status(500).send('Database error');
  }
};

