const multer = require('multer')

const allowedTypes = ['image/jpeg', 'image/png', 'image/webp']

// File disimpan di memori dulu, lalu dikirim ke Cloudinary
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, cb) => {
        if (!allowedTypes.includes(file.mimetype)) {
            return cb({ name: 'InvalidFileType' })
        }

        cb(null, true)
    }
}).single('image')

const uploadImage = (req, res, next) => {
    upload(req, res, (err) => {
        // Error tanpa nama khusus = form-data dari client rusak, jadi 400 bukan 500
        if (err?.name === 'Error') {
            return next({ name: 'BadRequest', message: 'Invalid upload' })
        }

        next(err)
    })
}

module.exports = uploadImage
