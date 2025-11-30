// ┌─────────────────────────────────────────────────────────────────────────┐
// │ AUTH CONTROLLER - Handles authentication and user profile logic         │
// │                                                                         │
// │ Purpose: Separates authentication and user-related business logic       │
// │ Contains: Register, Login, Logout, Profile operations                   │
// └─────────────────────────────────────────────────────────────────────────┘

const passport = require("passport");
const User = require("../models/user");
const Book = require("../models/book");
const { getPagination, getPaginationUrl } = require("../utils/Pagination");

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/register - Show Registration Form                            │
// └─────────────────────────────────────────────────────────────────────────┘
exports.showRegisterForm = (req, res) => {
  res.render("register");
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /users/register - User Registration                                │
// └─────────────────────────────────────────────────────────────────────────┘
exports.register = async (req, res) => {
  // Check for file validation errors
  if (req.fileValidationError) {
    return res.render("register", {
      errors: [{ msg: req.fileValidationError }],
    });
  }

  // Check for multer file size errors
  if (req.multerError) {
    return res.render("register", {
      errors: [{ msg: req.multerError }],
    });
  }

  // Check for validation errors
  if (req.validationErrors && req.validationErrors.length > 0) {
    return res.render("register", {
      errors: req.validationErrors,
    });
  }
  try {
    // Check if user with email already exists
    const existingUser = await User.findOne({ email: req.body.email });
    if (existingUser) {
      return res.render("register", {
        errors: [{ msg: "Email already registered" }],
      });
    }

    // Create new user from mongoose model
    let newUser = new User();
    // Assign attributes based on form data
    newUser.name = req.body.name;
    newUser.email = req.body.email;

    // Handle profile picture upload if provided
    if (req.file) {
      // Save the path relative to public directory
      newUser.profilePicturePath = '/uploads/' + req.file.filename;
    }

    // Use the setPassword method from the model
    await newUser.setPassword(req.body.password);
    
    // Save new user to MongoDB
    let result = await newUser.save();
    if (!result) {
      // Log error if failed
      return res.render("register", {
        errors: [{ msg: "Could not save user" }],
      });
    } else {
      // Route to login if user created
      res.redirect("/users/login");
    }
  } catch (err) {
    console.error("Registration error:", err);
    return res.render("register", {
      errors: [{ msg: err.message || "An error occurred during registration" }],
    });
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/login - Show Login Form                                      │
// └─────────────────────────────────────────────────────────────────────────┘
exports.showLoginForm = (req, res) => {
  res.render("login");
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /users/login - User Authentication                                 │
// └─────────────────────────────────────────────────────────────────────────┘
exports.login = (req, res, next) => {
  // Check for validation errors
  if (req.validationErrors && req.validationErrors.length > 0) {
    return res.render("login", {
      errors: req.validationErrors,
    });
  }
  // Authenticate using passport
  passport.authenticate("local", function (err, user, info) {
    if (err) {
      return next(err);
    }
    if (!user) {
      // Authentication failed - show error message
      return res.render("login", {
        errors: [{ msg: info ? info.message : "Invalid credentials" }],
      });
    }
    // Authentication succeeded - log in user
    req.logIn(user, function (err) {
      if (err) {
        return next(err);
      }
      // Save session to ensure it's persisted before redirect
      // Note: Passport may regenerate the session for security, which will invalidate
      // the CSRF token. The CSRF middleware will generate a new token on the next request.
      req.session.save(function (err) {
        if (err) {
          return next(err);
        }
        return res.redirect("/");
      });
    });
  })(req, res, next);
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/logout - Logout User                                         │
// └─────────────────────────────────────────────────────────────────────────┘
exports.logout = (req, res, next) => {
  // Function to logout user
  req.logout(function (err) {
    if (err) {
      return next(err);
    }
    res.redirect("/users/login");
  });
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ Helper function to render profile                                       │
// └─────────────────────────────────────────────────────────────────────────┘
const renderProfile = async (req, res, profileUserId) => {
  // Check if user is logged in
  if (!req.user) {
    return res.redirect("/users/login");
  }

  try {
    // Find the profile user
    const profileUser = await User.findById(profileUserId);
    if (!profileUser) {
      return res.status(404).send('User not found');
    }

    // Get pagination parameters from query string
    const page = req.query.page || 1;
    const limit = req.query.limit || 4;
    
    // Get total count of books for this user
    const totalItems = await Book.countDocuments({ user: profileUserId });
    
    // Calculate pagination metadata
    const pagination = getPagination(page, limit, totalItems);
    
    // Get profile user's books with pagination
    const books = await Book.find({ user: profileUserId })
      .sort({ createdAt: -1 })
      .skip(pagination.skip)
      .limit(pagination.itemsPerPage)
      .lean();
    
    // Check if viewing own profile
    const isOwnProfile = req.user._id.toString() === profileUserId;
    
    // Generate pagination URLs
    const baseUrl = isOwnProfile ? '/users/profile' : `/users/profile/${profileUserId}`;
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
    
    res.render("profile", {
      user: profileUser, // The profile being viewed
      loggedInUser: req.user, // The logged-in user (for permission checks)
      books: books,
      isOwnProfile: isOwnProfile,
      pagination: pagination,
      query: req.query, // Pass query params for error messages
    });
  } catch (err) {
    console.error("Error loading profile:", err);
    res.status(500).send("Error loading profile");
  }
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/profile - View Own Profile                                   │
// └─────────────────────────────────────────────────────────────────────────┘
exports.viewOwnProfile = async (req, res) => {
  await renderProfile(req, res, req.user._id.toString());
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ GET /users/profile/:userId - View Other User's Profile                  │
// └─────────────────────────────────────────────────────────────────────────┘
exports.viewUserProfile = async (req, res) => {
  await renderProfile(req, res, req.params.userId);
};

// ┌─────────────────────────────────────────────────────────────────────────┐
// │ POST /profile/picture - Update Profile Picture                          │
// └─────────────────────────────────────────────────────────────────────────┘
exports.updateProfilePicture = async (req, res) => {
  // Check for file validation errors
  if (req.fileValidationError) {
    return res.redirect('/profile?error=' + encodeURIComponent(req.fileValidationError));
  }

  // Check for multer file size errors
  if (req.multerError) {
    return res.redirect('/profile?error=' + encodeURIComponent(req.multerError));
  }

  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.redirect('/profile?error=' + encodeURIComponent('User not found'));
    }

    // Delete old profile picture if it exists
    if (user.profilePicturePath) {
      const fs = require('fs');
      const path = require('path');
      const oldPicturePath = path.join(__dirname, '../public', user.profilePicturePath);
      if (fs.existsSync(oldPicturePath)) {
        fs.unlinkSync(oldPicturePath);
      }
    }

    // Update profile picture path if file was uploaded
    if (req.file) {
      user.profilePicturePath = '/uploads/' + req.file.filename;
      await user.save();
    }

    res.redirect('/profile');
  } catch (err) {
    console.error('Error updating profile picture:', err);
    res.redirect('/profile?error=' + encodeURIComponent('Error updating profile picture'));
  }
};

