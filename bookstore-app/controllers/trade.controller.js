// ┌─────────────────────────────────────────────────────────────────────────┐
// │ TRADE CONTROLLER - Handles all trade-related business logic             │
// │                                                                         │
// │ Purpose: Separates trade business logic from routing                    │
// │ Contains: Create, Read, Update operations for trades                    │
// └─────────────────────────────────────────────────────────────────────────┘

const Trade = require('../models/trade');
const Book = require('../models/book');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/create - Show Create Trade Form                             │
// └─────────────────────────────────────────────────────────────────────────┘
exports.showCreateTradeForm = async (req, res) => {
  try {
    const { bookId } = req.query;
    
    if (!bookId) {
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'Book ID is required' }],
        book: null,
        requesterBooks: []
      });
    }

    const book = await Book.findById(bookId)
      .populate('user', 'name _id')
      .lean();

    if (!book) {
      return res.status(404).render('create_trade', {
        errors: [{ msg: 'Book not found' }],
        book: null
      });
    }

    // Check if book is available
    if (book.status !== 'available') {
      const requesterBooks = await Book.find({
        user: req.user._id,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'Book is not available for trade' }],
        book: book,
        requesterBooks: requesterBooks || []
      });
    }

    // Check requester is not the book owner
    if (book.user && req.user._id.toString() === book.user._id.toString()) {
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'You cannot request a trade for your own book' }],
        book: book,
        requesterBooks: []
      });
    }

    // Get requester's available books
    const requesterBooks = await Book.find({
      user: req.user._id,
      status: 'available'
    })
      .select('title author coverImagePath')
      .lean();

    res.render('create_trade', {
      errors: [],
      book: book,
      requesterBooks: requesterBooks || []
    });
  } catch (err) {
    console.error('Error showing create trade form:', err);
    res.status(500).render('create_trade', {
      errors: [{ msg: 'Error loading book' }],
      book: null,
      requesterBooks: []
    });
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades - Create Trade Request                                     │
// └─────────────────────────────────────────────────────────────────────────┘
exports.createTradeRequest = async (req, res, next) => {
  try {
    const { bookId, requesterBookId } = req.body;
    const requesterId = req.user._id;

    // Check for validation errors
    if (req.validationErrors && req.validationErrors.length > 0) {
      // Re-fetch book and requester's books for rendering
      const book = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: req.validationErrors,
        book: book || null,
        requesterBooks: requesterBooks
      });
    }

    // Find the book
    const book = await Book.findById(bookId)
      .populate('user', 'name _id');
    if (!book) {
      return res.status(404).render('create_trade', {
        errors: [{ msg: 'Book not found' }],
        book: null
      });
    }

    // Check if book is available
    if (book.status !== 'available') {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'Book is not available for trade' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Check requester is not the book owner
    if (!book.user || book.user.toString() === requesterId.toString()) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'You cannot request a trade for your own book' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Validate requesterBookId
    if (!requesterBookId) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'You must select a book to trade' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Find and validate the requester's book
    const requesterBook = await Book.findById(requesterBookId);
    if (!requesterBook) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'Book to trade not found' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Check requester owns the book they're offering
    if (requesterBook.user.toString() !== requesterId.toString()) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'You do not own the book you are trying to trade' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Check requester's book is available
    if (requesterBook.status !== 'available') {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'The book you are offering is not available for trade' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Check for duplicate pending trade
    const existingTrade = await Trade.findOne({
      book: bookId,
      requester: requesterId,
      requesterBook: requesterBookId,
      status: 'requested'
    });

    if (existingTrade) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'You already have a pending trade request for these books' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    // Create trade request
    if (!book.user) {
      const bookForRender = await Book.findById(bookId)
        .populate('user', 'name _id')
        .lean();
      const requesterBooks = await Book.find({
        user: requesterId,
        status: 'available'
      })
        .select('title author coverImagePath')
        .lean();
      return res.status(400).render('create_trade', {
        errors: [{ msg: 'Book owner information is missing' }],
        book: bookForRender,
        requesterBooks: requesterBooks
      });
    }

    const trade = new Trade({
      book: bookId,
      requesterBook: requesterBookId,
      requester: requesterId,
      responder: book.user, // Book owner is the responder
      status: 'requested',
      requestedAt: new Date()
    });

    const savedTrade = await trade.save();
    
    // Redirect to trade detail page
    res.redirect('/trades/' + savedTrade._id);
  } catch (err) {
    console.error('Error creating trade request:', err);
    return next(err);
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/:id - Get Single Trade                                      │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getTrade = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id)
      .populate('book')
      .populate('requesterBook')
      .populate('requester', 'name email')
      .populate('responder', 'name email')
      .lean();

    if (!trade) {
      return res.status(404).send('Trade not found');
    }

    // Check if user is involved in this trade
    const userId = req.user._id.toString();
    if ((!trade.requester || !trade.requester._id || trade.requester._id.toString() !== userId) && 
        (!trade.responder || !trade.responder._id || trade.responder._id.toString() !== userId)) {
      return res.status(403).send('You do not have permission to view this trade');
    }

    res.render('trade', { trade });
  } catch (err) {
    console.error('Error fetching trade:', err);
    res.status(500).send('Database error');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades - Get All User's Trades                                     │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getMyTrades = async (req, res) => {
  try {
    const userId = req.user._id;

    const trades = await Trade.find({
      $or: [
        { requester: userId },
        { responder: userId }
      ]
    })
      .populate('book', 'title author coverImagePath')
      .populate('requesterBook', 'title author coverImagePath')
      .populate('requester', 'name')
      .populate('responder', 'name')
      .sort({ requestedAt: -1 })
      .lean();

    res.render('trades', { 
      trades,
      filter: 'all'
    });
  } catch (err) {
    console.error('Error fetching trades:', err);
    res.status(500).send('Database error');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/my-requests - Get Trades User Requested                     │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getMyTradeRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const trades = await Trade.find({ requester: userId })
      .populate('book', 'title author coverImagePath')
      .populate('requesterBook', 'title author coverImagePath')
      .populate('requester', 'name')
      .populate('responder', 'name')
      .sort({ requestedAt: -1 })
      .lean();

    res.render('trades', { 
      trades,
      filter: 'my-requests'
    });
  } catch (err) {
    console.error('Error fetching trade requests:', err);
    res.status(500).send('Database error');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/for-my-books - Get Trades for User's Books                  │
// └─────────────────────────────────────────────────────────────────────────┘
exports.getTradeRequestsForMyBooks = async (req, res) => {
  try {
    const userId = req.user._id;

    const trades = await Trade.find({ responder: userId })
      .populate('book', 'title author coverImagePath')
      .populate('requesterBook', 'title author coverImagePath')
      .populate('requester', 'name')
      .populate('responder', 'name')
      .sort({ requestedAt: -1 })
      .lean();

    res.render('trades', { 
      trades,
      filter: 'for-my-books'
    });
  } catch (err) {
    console.error('Error fetching trades for my books:', err);
    res.status(500).send('Database error');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/accept - Accept Trade Request                          │
// │                                                                         │
// │ Business Rules:                                                         │
// │   - Only responder (book owner) can accept                              │
// │   - Status must be "requested"                                          │
// │   - Updates book.status to "reserved"                                   │
// └─────────────────────────────────────────────────────────────────────────┘
exports.acceptTrade = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id);
    if (!trade) {
      return res.status(404).send('Trade not found');
    }

    // Check if user is the responder (book owner)
    if (trade.responder.toString() !== req.user._id.toString()) {
      return res.status(403).send('Only the book owner can accept trade requests');
    }

    // Validate status transition: can only accept if status is "requested"
    if (trade.status !== 'requested') {
      return res.status(400).send(`Cannot accept trade. Current status: ${trade.status}`);
    }

    // Update trade status and timestamp
    trade.status = 'accepted';
    trade.acceptedAt = new Date();
    await trade.save();

    // Update both books status to "reserved"
    if (trade.book) {
      await Book.updateOne({ _id: trade.book }, { status: 'reserved' });
    }
    // Only update requesterBook if it exists (for old trades, this might be undefined)
    if (trade.requesterBook) {
      await Book.updateOne({ _id: trade.requesterBook }, { status: 'reserved' });
    }

    res.redirect('/trades/' + trade._id);
  } catch (err) {
    console.error('Error accepting trade:', err);
    res.status(500).send('Error accepting trade');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/ship - Ship Trade                                      │
// │                                                                         │
// │ Business Rules:                                                         │
// │   - Only responder (book owner) can ship                                │
// │   - Status must be "accepted"                                           │
// │   - Requires trackingNumber and carrier                                 │
// └─────────────────────────────────────────────────────────────────────────┘
exports.shipTrade = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id);
    if (!trade) {
      return res.status(404).send('Trade not found');
    }

    // Check if user is the responder (book owner)
    if (trade.responder.toString() !== req.user._id.toString()) {
      return res.status(403).send('Only the book owner can ship the book');
    }

    // Validate status transition: can only ship if status is "accepted"
    if (trade.status !== 'accepted') {
      return res.status(400).send(`Cannot ship trade. Current status: ${trade.status}`);
    }

    // Check for validation errors (trackingNumber and carrier)
    if (req.validationErrors && req.validationErrors.length > 0) {
      // Re-fetch trade with populated fields for rendering
      const populatedTrade = await Trade.findById(req.params.id)
        .populate('book')
        .populate('requesterBook')
        .populate('requester', 'name email')
        .populate('responder', 'name email')
        .lean();
      return res.status(400).render('trade', {
        trade: populatedTrade,
        errors: req.validationErrors
      });
    }

    // Validate trackingNumber and carrier are provided
    const { trackingNumber, carrier } = req.body;
    if (!trackingNumber || !carrier) {
      // Re-fetch trade with populated fields for rendering
      const populatedTrade = await Trade.findById(req.params.id)
        .populate('book')
        .populate('requesterBook')
        .populate('requester', 'name email')
        .populate('responder', 'name email')
        .lean();
      return res.status(400).render('trade', {
        trade: populatedTrade,
        errors: [{ msg: 'Tracking number and carrier are required' }]
      });
    }

    // Update trade status and shipping info
    trade.status = 'shipped';
    trade.trackingNumber = trackingNumber;
    trade.carrier = carrier;
    trade.shippedAt = new Date();
    await trade.save();

    res.redirect('/trades/' + trade._id);
  } catch (err) {
    console.error('Error shipping trade:', err);
    res.status(500).send('Error shipping trade');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/receive - Receive Trade                                │
// │                                                                         │
// │ Business Rules:                                                         │
// │   - Only requester can receive                                          │
// │   - Status must be "shipped"                                            │
// │   - Transfers book ownership to requester                               │
// │   - Updates book.status to "available"                                  │
// └─────────────────────────────────────────────────────────────────────────┘
exports.receiveTrade = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id);
    if (!trade) {
      return res.status(404).send('Trade not found');
    }

    // Check if user is the requester
    if (trade.requester.toString() !== req.user._id.toString()) {
      return res.status(403).send('Only the requester can mark the trade as received');
    }

    // Validate status transition: can only receive if status is "shipped"
    if (trade.status !== 'shipped') {
      return res.status(400).send(`Cannot receive trade. Current status: ${trade.status}`);
    }

    // Update trade status and timestamp
    trade.status = 'received';
    trade.receivedAt = new Date();
    await trade.save();

    // Transfer ownership of both books
    // Requester receives the responder's book (the book they wanted)
    if (trade.book) {
      await Book.updateOne(
        { _id: trade.book },
        { 
          user: trade.requester,
          status: 'available' // Reset status to available
        }
      );
    }

    // Responder receives the requester's book (the book they offered)
    if (trade.requesterBook) {
      await Book.updateOne(
        { _id: trade.requesterBook },
        { 
          user: trade.responder,
          status: 'available' // Reset status to available
        }
      );
    }

    res.redirect('/trades/' + trade._id);
  } catch (err) {
    console.error('Error receiving trade:', err);
    res.status(500).send('Error receiving trade');
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/cancel - Cancel Trade                                  │
// │                                                                         │
// │ Business Rules:                                                         │
// │   - Only responder (book owner) can cancel                              │
// │   - Cannot cancel if status is "received"                               │
// │   - If book.status is "reserved", set back to "available"               │
// └─────────────────────────────────────────────────────────────────────────┘
exports.cancelTrade = async (req, res) => {
  try {
    const trade = await Trade.findById(req.params.id);
    if (!trade) {
      return res.status(404).send('Trade not found');
    }

    // Check if user is the responder (book owner)
    if (trade.responder.toString() !== req.user._id.toString()) {
      return res.status(403).send('Only the book owner can cancel trade requests');
    }

    // Validate status: cannot cancel if already received
    if (trade.status === 'received') {
      return res.status(400).send('Cannot cancel a trade that has already been received');
    }

    // Update trade status and timestamp
    trade.status = 'canceled';
    trade.canceledAt = new Date();
    await trade.save();

    // If books were reserved, set them back to available
    if (trade.book) {
      const book = await Book.findById(trade.book);
      if (book && book.status === 'reserved') {
        await Book.updateOne({ _id: trade.book }, { status: 'available' });
      }
    }
    
    // Only update requesterBook if it exists (for old trades, this might be undefined)
    if (trade.requesterBook) {
      const requesterBook = await Book.findById(trade.requesterBook);
      if (requesterBook && requesterBook.status === 'reserved') {
        await Book.updateOne({ _id: trade.requesterBook }, { status: 'available' });
      }
    }

    res.redirect('/trades/' + trade._id);
  } catch (err) {
    console.error('Error canceling trade:', err);
    res.status(500).send('Error canceling trade');
  }
};

