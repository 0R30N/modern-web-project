// ┌─────────────────────────────────────────────────────────────────────────┐
// │ MULTER - Image Upload Configuration                                     │
// │                                                                         │
// │ Purpose: Handles file uploads for book cover images                     │
// │                                                                         │
// │ Configuration:                                                          │
// │   - File Size Limit: 2 MB maximum                                       │
// │   - Allowed Types: JPG, PNG, WEBP only                                  │
// │   - Filename: Sanitized (removes special chars) + timestamp for unique  │
// │                                                                         │
// │ Usage in routes:                                                        │
// │   router.post('/add', upload.single('coverImage'), handler)             │
// │                                                                         │
// │ In route handler:                                                       │
// │   - req.file contains uploaded file info (if file was uploaded)         │
// │   - req.file.filename = sanitized filename                              │
// │   - req.file.path = full path to saved file                             │
// │   - req.fileValidationError = error message if validation failed        │
// │                                                                         │
// │ File Filter:                                                            │
// │   - Only accepts: image/jpeg, image/jpg, image/png, image/webp          │
// │   - Rejects all other file types with clear error message               │
// │                                                                         │
// │ Security:                                                               │
// │   - Filenames sanitized to prevent path traversal attacks               │
// │   - File type validation prevents malicious file uploads                │
// │   - Size limit prevents DoS attacks                                     │
// └─────────────────────────────────────────────────────────────────────────┘
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../public/uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Configure storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadsDir);
  },
  filename: function (req, file, cb) {
    // Sanitize filename: remove special characters, keep only alphanumeric, dots, hyphens, underscores
    const sanitizedName = file.originalname
      .replace(/[^a-zA-Z0-9.-]/g, '_')
      .toLowerCase();
    
    // Add timestamp to ensure uniqueness
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const ext = path.extname(sanitizedName);
    const nameWithoutExt = path.basename(sanitizedName, ext);
    
    cb(null, nameWithoutExt + '-' + uniqueSuffix + ext);
  }
});

// File filter - only accept jpg, png, webp
const fileFilter = (req, file, cb) => {
  // If no file is uploaded, that's okay (file is optional)
  if (!file) {
    return cb(null, true);
  }

  const allowedTypes = /jpeg|jpg|png|webp/;
  // Remove the dot from extension before testing
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');
  const extname = allowedTypes.test(ext);
  const mimetype = allowedTypes.test(file.mimetype);

  if (mimetype && extname) {
    return cb(null, true);
  } else {
    // Store error in request for route handler to access
    req.fileValidationError = 'Only jpg, png, and webp images are allowed';
    cb(null, false);
  }
};

// Configure multer
const upload = multer({
  storage: storage,
  limits: {
    fileSize: 2 * 1024 * 1024 // 2 MB limit
  },
  fileFilter: fileFilter
});

module.exports = upload;

