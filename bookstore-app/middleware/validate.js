// ┌─────────────────────────────────────────────────────────────────────────┐
// │ #10: VALIDATE() WRAPPER - Express-Validator Middleware                  │
// │                                                                         │
// │ Purpose: Wraps express-validator to create reusable validation          │
// │          middleware that runs validations and stores errors             │
// │                                                                         │
// │ Usage: Instead of manually running check() and validationResult():      │
// │                                                                         │
// │   Before:                                                               │
// │     await check('title', 'Required').notEmpty().run(req);               │
// │     const errors = validationResult(req);                               │
// │                                                                         │
// │   After:                                                                │
// │     router.post('/route', validate([                                    │
// │       check('title', 'Required').notEmpty()                             │
// │     ]), handler);                                                       │
// │                                                                         │
// │ Behavior:                                                               │
// │   - Runs all validations in the array                                   │
// │   - If errors found: stores in req.validationErrors                     │
// │   - Route handler can check req.validationErrors to display errors      │
// │   - Cleaner, more maintainable validation code                          │
// └─────────────────────────────────────────────────────────────────────────┘
const { validationResult } = require('express-validator');

module.exports = function validate(validations) {
  return async (req, res, next) => {
    // Run all validations
    for (const validation of validations) {
      await validation.run(req);
    }

    // Check for errors
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      // Store errors in request for route handler to use
      req.validationErrors = errors.array();
      return next(); // Continue to route handler which can check req.validationErrors
    }

    next();
  };
};

