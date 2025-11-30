const express = require('express');
const router = express.Router();

// Import controller
const homeController = require('../controllers/home.controller');

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET / - Homepage (lists all books)                                      │
// │                                                                         │
// │ Controller: Fetches all books and renders homepage                      │
// └─────────────────────────────────────────────────────────────────────────┘
router.get('/', homeController.getHomepage);

module.exports = router;
