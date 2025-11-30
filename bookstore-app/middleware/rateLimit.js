// ┌─────────────────────────────────────────────────────────────────────────┐
// │ RATE LIMITING MIDDLEWARE - Request Rate Limiting                        │
// │                                                                         │
// │ Purpose: Prevents abuse by limiting number of requests from same IP     │
// │          - Prevents brute force attacks on authentication               │
// │          - Prevents spam and resource exhaustion                        │
// │                                                                         │
// │ Usage: Import and use in route files:                                   │
// │ const { authLimiter, createLimiter } = require('./middleware/rateLimit')│
// │        router.post('/login', authLimiter, handler);                     │
// │                                                                         │
// │ Configuration:                                                          │
// │   - authLimiter: 5 requests per 15 minutes (for login/register)         │
// │   - createLimiter: 10 requests per 15 minutes (for book creation)       │
// │                                                                         │
// │ Behavior:                                                               │
// │   - Tracks requests by IP address                                       │
// │   - Returns 429 Too Many Requests when limit exceeded                   │
// │   - Includes Retry-After header indicating when to retry                │
// └─────────────────────────────────────────────────────────────────────────┘
const rateLimit = require('express-rate-limit');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ AUTH LIMITER - Authentication Endpoints                                 │
// │                                                                         │
// │ Purpose: Prevents brute force attacks on login/register                 │
// │                                                                         │
// │ Configuration:                                                          │
// │   - Window: 15 minutes                                                  │
// │   - Max Requests: 5 attempts per IP per window                          │
// │   - Applies to: /users/login and /users/register POST routes            │
// │                                                                         │
// │ Behavior:                                                               │
// │   - Tracks requests by IP address                                       │
// │   - After 5 failed attempts, blocks for 15 minutes                      │
// │   - Returns 429 Too Many Requests with error message                    │
// │                                                                         │
// │ Security Benefit: Prevents automated password guessing attacks          │
// └─────────────────────────────────────────────────────────────────────────┘
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 requests per windowMs
  message: 'Too many login attempts, please try again later.',
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
});

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ CREATE LIMITER - Book Creation Endpoints                                │
// │                                                                         │
// │ Purpose: Prevents spam and abuse of book creation functionality         │
// │                                                                         │
// │ Configuration:                                                          │
// │   - Window: 15 minutes                                                  │
// │   - Max Requests: 10 book creations per IP per window                   │
// │   - Applies to: /books/add POST route                                   │
// │                                                                         │
// │ Behavior:                                                               │
// │   - Tracks book creation requests by IP address                         │
// │   - After 10 creations, blocks for 15 minutes                           │
// │   - Returns 429 Too Many Requests with error message                    │
// │                                                                         │
// │ Security Benefit: Prevents automated spam and resource exhaustion       │
// └─────────────────────────────────────────────────────────────────────────┘
const createLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: 'Too many book creation attempts, please try again later.',
  standardHeaders: true, // Return rate limit info in `RateLimit-*` headers
  legacyHeaders: false, // Disable `X-RateLimit-*` headers
});

module.exports = {
  authLimiter,
  createLimiter
};

