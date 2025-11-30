// Import passport-local and user schema
const LocalStrategy = require("passport-local").Strategy;
const User = require("../models/user");

module.exports = function (passport) {
  // Local Strategy
  passport.use(
    // Create local strategy with email as username
    new LocalStrategy({ usernameField: "email" }, async function (
      email,
      password,
      done
    ) {
      try {
        // Use email to query user
        let query = { email: email };
        const user = await User.findOne(query);
        
        // If user is not found
        if (!user) {
          return done(null, false, { message: "User not found" });
        }

        // Check if user has a passwordHash
        if (!user.passwordHash) {
          return done(null, false, { message: "User account error: no password set" });
        }

        // Use the validatePassword method from the model
        const isMatch = await user.validatePassword(password);
        
        // If hashed passwords match
        if (isMatch) {
          // Login succeeded
          return done(null, user);
        } else {
          return done(null, false, { message: "Invalid credentials" });
        }
      } catch (err) {
        console.log(err);
        return done(err);
      }
    })
  );

  // Determines which data is saved in the session
  passport.serializeUser(function (user, done) {
    done(null, user.id);
  });

  // User object attached to request under req.user
  passport.deserializeUser(async function (id, done) {
    try {
      const user = await User.findById(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });
};
