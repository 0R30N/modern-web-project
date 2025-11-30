// ┌─────────────────────────────────────────────────────────────────────────┐
// │ ERROR HANDLER MIDDLEWARE - Centralized Error Handling                   │
// │                                                                         │
// │ Purpose: Catches all errors from routes and provides consistent         │
// │          error handling and user-friendly error pages                   │
// │                                                                         │
// │ Usage: Automatically catches errors when route handlers call next(err)  │
// │                                                                         │
// │ Behavior:                                                               │
// │   - Logs error details to console (for debugging)                       │
// │   - Sets appropriate HTTP status code (defaults to 500)                 │
// │   - Renders error.pug view with error message                           │
// │   - In development: shows full error stack trace                        │
// │   - In production: shows user-friendly message only                     │
// │                                                                         │
// └─────────────────────────────────────────────────────────────────────────┘
module.exports = function errorHandler(err, req, res, next) {
  // Log the error
  console.error('Error:', err);
  console.error('Stack:', err.stack);

  // Set default status code
  const status = err.status || err.statusCode || 500;

  // Set status and render error view
  res.status(status);
  
  // Render error page (you can create an error.pug view)
  res.render('error', {
    title: 'Error',
    message: err.message || 'An error occurred',
    error: process.env.NODE_ENV === 'development' ? err : {},
    status: status
  });
};

