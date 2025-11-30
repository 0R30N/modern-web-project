const express = require("express");
const router = express.Router();

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /about - About Page                                                 │
// │                                                                         │
// │ Purpose: Static about page for the platform                             │
// │ Access: Public                                                          │
// │ Response: Renders about.pug                                             │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/", (req, res) => {
  res.render('about', {
    title: 'About BookBridge'
  });
});

module.exports = router;

