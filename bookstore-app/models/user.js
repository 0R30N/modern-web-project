let mongoose = require("mongoose");
const bcrypt = require('bcryptjs');


// User Schema
let userSchema = mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true,
      },
    
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
      },
    
      passwordHash: {
        type: String,
        required: true,
      },
    
      city: {
        type: String,
        trim: true,
      },
    
      postalCode: {
        type: String,
        trim: true,
      },
    
      language: {
        type: String,
        default: 'en',
        trim: true,
      },
    
      profilePicturePath: {
        type: String,
        trim: true,
      },
    
      createdAt: {
        type: Date,
        default: Date.now,
      },
    });
    
    // Indexes
    userSchema.index({ email: 1 }, { unique: true });
    
    // METHODS
    userSchema.methods.setPassword = async function (plainPassword) {
      const salt = await bcrypt.genSalt(10);
      this.passwordHash = await bcrypt.hash(plainPassword, salt);
    };
    
    userSchema.methods.validatePassword = async function (plainPassword) {
      return bcrypt.compare(plainPassword, this.passwordHash);
    };
    
let User = mongoose.model('User', userSchema);

module.exports = User;