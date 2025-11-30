// ┌─────────────────────────────────────────────────────────────────────────┐
// │ AUTHGUARD MIDDLEWARE - Authentication Check                             │
// │                                                                         │
// │ Purpose: Ensures user is logged in before accessing protected routes    │
// │                                                                         │
// │ Usage: Add as middleware to any route that requires authentication:     │
// │        router.get('/protected', authGuard, (req, res) => { ... })       │
// │                                                                         │
// │ Behavior:                                                               │
// │   - If user is logged in (req.user exists): allows request to proceed   │
// │   - If user is NOT logged in: redirects to /users/login                 │
// └─────────────────────────────────────────────────────────────────────────┘
module.exports = function authGuard(req, res, next) {
  if (!req.user) {
    return res.redirect('/users/login');
  }
  next();
};

