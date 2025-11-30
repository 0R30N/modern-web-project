const express = require("express");
const router = express.Router();

// Import custom middleware
const authGuard = require("../middleware/authGuard");
const validate = require("../middleware/validate");

// Import controllers
const tradeController = require("../controllers/trade.controller");

// Import validators
const { createTrade, shipTrade } = require("../validators/trade.validator");

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades - Redirect to My Requests (default view)                    │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Redirects to /trades/my-requests                                    │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/", authGuard, (req, res) => {
  res.redirect("/trades/my-requests");
});

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/my-requests - List Trades User Requested                    │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Lists trades where user is the requester               │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/my-requests", authGuard, tradeController.getMyTradeRequests);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/for-my-books - List Trades for User's Books                 │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Lists trades where user is the responder (book owner)  │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/for-my-books", authGuard, tradeController.getTradeRequestsForMyBooks);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/create - Show Create Trade Form                             │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Shows form to create trade request                     │
// │                                                                         │
// │ Note: Must be defined BEFORE /:id to avoid route conflicts              │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/create", authGuard, tradeController.showCreateTradeForm);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades - Create Trade Request                                     │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard  - Requires user to be logged in                          │
// │   - validate() (#10) - Validates bookId                                 │
// │   - Controller - Creates new trade request                              │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/", authGuard, validate(createTrade), tradeController.createTradeRequest);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /trades/:id - View Single Trade Detail                              │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Shows trade details (only if user is involved)         │
// └─────────────────────────────────────────────────────────────────────────┘
router.get("/:id", authGuard, tradeController.getTrade);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/accept - Accept Trade Request                          │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Accepts trade (only responder can accept)              │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/:id/accept", authGuard, tradeController.acceptTrade);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/ship - Ship Trade                                      │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - validate() - Validates trackingNumber and carrier                   │
// │   - Controller - Marks trade as shipped (only responder can ship)       │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/:id/ship", authGuard, validate(shipTrade), tradeController.shipTrade);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/receive - Receive Trade                                │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Marks trade as received and transfers ownership        │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/:id/receive", authGuard, tradeController.receiveTrade);

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /trades/:id/cancel - Cancel Trade                                  │
// │                                                                         │
// │ Middleware:                                                             │
// │   - authGuard - Requires user to be logged in                           │
// │   - Controller - Cancels trade (responder can cancel)                   │
// └─────────────────────────────────────────────────────────────────────────┘
router.post("/:id/cancel", authGuard, tradeController.cancelTrade);

module.exports = router;

