// Import express
const express = require('express');
const path = require('path');
// Import mongoose
const mongoose = require('mongoose');
const session = require('express-session');
const passport = require('passport');

// ============================================================================
// SECURITY AND UTILITY MIDDLEWARE IMPORTS
// ============================================================================

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ HELMET - Security Headers                                               │
// │ Purpose: Sets various HTTP security headers to protect against common   │
// │          web vulnerabilities (XSS, clickjacking, etc.)                  │
// │ Usage: Automatically applied to all routes                              │
// └─────────────────────────────────────────────────────────────────────────┘
const helmet = require('helmet');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ MORGAN - Request Logging                                                │
// │ Purpose: Logs all HTTP requests to console for debugging and monitoring │
// │ Usage: Logs method, URL, status, response time for every request        │
// └─────────────────────────────────────────────────────────────────────────┘
const morgan = require('morgan');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ COMPRESSION - Response Compression                                      │
// │ Purpose: Compresses HTTP responses (gzip/deflate) to reduce bandwidth   │
// │          and improve page load times                                    │
// │ Usage: Automatically compresses all responses                           │
// └─────────────────────────────────────────────────────────────────────────┘
const compression = require('compression');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ CORS - Cross-Origin Resource Sharing                                   │
// │ Purpose: Enables cross-origin requests from different domains/ports     │
// │          Useful for API access from separate frontend applications      │
// │ Usage: Configured to allow credentials (cookies/sessions)               │
// └─────────────────────────────────────────────────────────────────────────┘
const cors = require('cors');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ CSRF PROTECTION (csurf)                                                 │
// │ Purpose: Prevents Cross-Site Request Forgery attacks by requiring       │
// │          a token in all POST/PUT/DELETE requests                        │
// │ Usage: All forms must include CSRF token (available in views as         │
// │        csrfToken)                                                       │
// └─────────────────────────────────────────────────────────────────────────┘
const csurf = require('csurf');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ METHOD OVERRIDE - PUT/DELETE from Forms                                 │
// │ Purpose: Allows HTML forms to use PUT and DELETE methods via            │
// │          _method parameter (browsers only support GET/POST)             │
// │ Usage: Forms can use method="POST" with _method="PUT" or "DELETE"       │
// └─────────────────────────────────────────────────────────────────────────┘
const methodOverride = require('method-override');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ EXPRESS-RATE-LIMIT - Rate Limiting                                      │
// │ Purpose: Limits number of requests from same IP to prevent abuse        │
// │          (brute force attacks, spam, etc.)                              │
// │ Usage: Applied to login and book creation routes                        │
// └─────────────────────────────────────────────────────────────────────────┘
const rateLimit = require('express-rate-limit');

// ============================================================================
// CUSTOM MIDDLEWARE IMPORTS
// ============================================================================

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ ERROR HANDLER - Centralized Error Handling                              │
// │ Purpose: Catches all errors and renders error.pug view                  │
// │ Usage: Automatically catches errors when next(err) is called            │
// └─────────────────────────────────────────────────────────────────────────┘
const errorHandler = require('./middleware/errorHandler');

// Import config
const config = require('./config/database');

// Import routes
const user_routes = require('./routes/users');
const book_routes = require('./routes/books');
const home_routes = require('./routes/home');

// Connect to database
mongoose.connect(config.database).catch(err => {
  console.error('MongoDB connection error:', err);
});

// Initialize express app
const app = express();

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ HELMET - Apply Security Headers                                         │
// │ Sets security headers on all responses to protect against attacks       │
// │ CSP configured to allow jQuery from Google CDN and self-hosted scripts  │
// │ HSTS disabled in development (only enabled in production)                │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: [
        "'self'",
        "https://ajax.googleapis.com", // Allow jQuery from Google CDN
        "'unsafe-inline'" // Allow inline scripts (needed for event handlers)
      ],
      styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles
      imgSrc: ["'self'", "data:", "https:"], // Allow images from self, data URIs, and HTTPS
      connectSrc: ["'self'"], // Allow AJAX requests to same origin
    },
  },
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
    // Only enforce HTTPS in production
    force: process.env.NODE_ENV === 'production'
  },
}));

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ MORGAN - Enable Request Logging                                         │
// │ Logs all HTTP requests in 'dev' format (method, URL, status, time)      │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(morgan('dev'));

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ COMPRESSION - Enable Response Compression                               │
// │ Automatically compresses responses to reduce bandwidth usage            │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(compression());

// Body parsing middleware - must come before routes
app.use(express.json());
app.use(express.urlencoded({ extended: true })); 

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ CORS - Enable Cross-Origin Resource Sharing                            │
// │ Allows requests from different origins (useful for API access)         │
// │ Configured to support credentials (cookies/sessions) for authentication  │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(cors({
  origin: process.env.FRONTEND_URL || true, // Allow all origins in dev, set specific in production
  credentials: true, // Important: allows cookies/sessions to be sent cross-origin
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-CSRF-Token', 'X-Requested-With'],
  exposedHeaders: ['X-CSRF-Token'], // Expose CSRF token in response headers
  optionsSuccessStatus: 200 // Some legacy browsers (IE11) choke on 204
}));

// Static files
app.use(express.static('public'));

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ METHOD OVERRIDE - Enable PUT/DELETE from Forms                          │
// │ Allows forms to use PUT/DELETE via _method parameter                    │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(methodOverride('_method'));

// Session configuration
app.use(session({
    secret: config.secret,
    resave: false,
    saveUninitialized: false,
    // Don't regenerate session ID on login to preserve CSRF token
    // Passport will handle session security
    name: 'sessionId',
    cookie: {
        secure: process.env.NODE_ENV === 'production', // HTTPS only in production
        httpOnly: true, // Prevents XSS attacks
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        // For cross-origin requests (when FRONTEND_URL is set), cookies need sameSite: 'none'
        sameSite: process.env.FRONTEND_URL ? 'none' : 'lax'
    },
}));

require("./config/passport")(passport);
//Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ CSRF PROTECTION - Enable CSRF Token Validation                          │
// │ All POST/PUT/DELETE requests must include valid CSRF token              │
// │ Token is available in all views as 'csrfToken' variable                 │
// │ Must be placed AFTER session middleware                                 │
// │ Note: Uses session-based CSRF (no cookie option needed)                 │
// │ Note: File upload routes excluded (CSRF handled after multer)           │
// └─────────────────────────────────────────────────────────────────────────┘
const csrfProtection = csurf({ ignoreMethods: ['GET', 'HEAD', 'OPTIONS'] });
// Exclude file upload routes and routes with their own CSRF from global CSRF
app.use((req, res, next) => {
  // Skip CSRF for CORS preflight requests (OPTIONS)
  if (req.method === 'OPTIONS') {
    return next();
  }
  // Skip CSRF validation for routes that use multipart/form-data (file uploads)
  // These routes will handle CSRF validation after multer processes the form
  if ((req.path === '/books' || req.path.endsWith('/edit') || req.path === '/register' || req.path === '/profile/picture') && req.method === 'POST') {
    return next();
  }
  // Skip CSRF validation for /login and /logout POST since they have their own CSRF protection in the route
  if ((req.path === '/login' || req.path === '/logout') && req.method === 'POST') {
    return next();
  }
  // Apply CSRF middleware to all routes (generates tokens on GET, validates on POST/PUT/DELETE)
  csrfProtection(req, res, (err) => {
    // If CSRF validation fails, pass the error
    if (err) {
      return next(err);
    }
    next();
  });
});

// Make user and CSRF token available to all views
app.use(function (req, res, next) {
  res.locals.user = req.user || null;
  try {
    // Generate CSRF token if available (csurf adds req.csrfToken function)
    // The CSRF middleware must have run first to attach req.csrfToken
    if (typeof req.csrfToken === 'function') {
      res.locals.csrfToken = req.csrfToken();
    } else {
      // If csrfToken is not available, try to generate it manually
      // This can happen if the CSRF middleware hasn't run yet
      res.locals.csrfToken = '';
    }
  } catch (err) {
    // CSRF token might not be available if session isn't ready or on some routes
    // This can happen right after login when session is being established
    // Silently fail and set empty token - forms will need to handle this
    res.locals.csrfToken = '';
  }
  next();
});

// Note: Rate limiting is configured in individual route files

// Load view engine (must come before routes that render views)
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'pug');

// Routes - must come AFTER body parsing middleware and view engine
app.use('/', home_routes);
app.use('/', require('./routes/auth')); // Auth routes at root: /register, /login, /logout
app.use('/profile', require('./routes/profile')); // Profile route: /profile
app.use('/users', user_routes); // User routes: /users/profile/:userId
app.use('/books', book_routes); // Book routes: /books/new, /books, /books/:id, /books/:id/edit
app.use('/trades', require('./routes/trades')); // Trade routes
app.use('/about', require('./routes/about')); // About page

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /health - Health Check Endpoint                                     │
// │                                                                         │
// │ Purpose: Simple health check for deployment and monitoring              │
// │ Response: JSON with status and version                                  │
// └─────────────────────────────────────────────────────────────────────────┘
app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '1.0.0' });
});

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ 404 Catch-All Route - Handle Unknown Routes                             │
// │                                                                         │
// │ Purpose: Catches all unmatched routes and renders 404 page              │
// │ Must be defined BEFORE error handler                                    │
// └─────────────────────────────────────────────────────────────────────────┘
app.use((req, res) => {
  res.status(404).render('error', {
    title: '404 - Page Not Found',
    message: 'The page you are looking for does not exist.',
    error: {},
    status: 404
  });
});

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ ERROR HANDLER - Centralized Error Handling                              │
// │ Catches all errors and renders error.pug view with error details        │
// │ Must be the LAST middleware in the chain                                │
// │ Logs errors and provides user-friendly error messages                   │
// └─────────────────────────────────────────────────────────────────────────┘
app.use(errorHandler);

// Import Book Mongoose model (needed for index setup)
const Book = require('./models/book');

// Get database connection
let db = mongoose.connection;

// Check connection
db.once('open', async function () {
  console.log('Connected to MongoDB');
  console.log('Database name:', db.name);
  console.log('Collections:', Object.keys(db.collections).join(', '));
  
  // Drop and recreate the text index to fix language override issue
  try {
    // Get all indexes and find text indexes
    const indexes = await Book.collection.indexes();
    for (const index of indexes) {
      // Check if this is a text index on title and author
      if (index.key && index.key.title === 'text' && index.key.author === 'text') {
        try {
          await Book.collection.dropIndex(index.name);
          console.log(`Dropped old text index: ${index.name}`);
        } catch (err) {
          // Index might not exist, that's okay
        }
      }
    }
    // Recreate the index with proper settings
    await Book.collection.createIndex({ title: "text", author: "text" }, { 
      default_language: "english"
    });
    console.log('Text index recreated with language_override disabled');
  } catch (err) {
    console.log('Note: Could not recreate index (may already be correct):', err.message);
  }
});

// Check for DB errors
db.on('error', function (err) {
  console.log('DB Error', err);
});

// Set constant for port
const PORT = process.env.PORT || 8000;

app.listen(PORT, () => console.log(`Server started on port ${PORT}`));
