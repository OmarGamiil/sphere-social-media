const cloudinary = require('cloudinary').v2;
const multer = require('multer');

const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
} else {
  console.log('WARNING: Cloudinary credentials missing. Uploads will fall back to Base64 Data URIs.');
}

// Memory storage is used to easily switch between Cloudinary streaming and Base64 fallbacks
const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images and videos are allowed.'), false);
    }
  }
});

/**
 * Uploads a file buffer to Cloudinary, or returns a base64 Data URI as a fallback
 * @param {Buffer} fileBuffer 
 * @param {string} mimeType 
 * @returns {Promise<string>} The uploaded URL or base64 string
 */
const uploadToCloudinary = (fileBuffer, mimeType) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured) {
      // Fallback to base64 Data URI
      const base64Str = fileBuffer.toString('base64');
      return resolve(`data:${mimeType};base64,${base64Str}`);
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'social_media_app',
        resource_type: 'auto',
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result.secure_url);
      }
    );

    uploadStream.end(fileBuffer);
  });
};

module.exports = {
  cloudinary,
  upload,
  uploadToCloudinary,
  isCloudinaryConfigured
};
