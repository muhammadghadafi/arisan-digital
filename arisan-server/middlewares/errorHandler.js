const errorHandler = (err, req, res, next) => {
    let status = 500
    let response = { message: 'Internal Server Error' }

    if (err.name === 'SequelizeValidationError' || err.name === 'SequelizeUniqueConstraintError') {
        status = 400
        response = {
            message: 'Validation error',
            errors: err.errors.map((el) => ({ field: el.path, message: el.message }))
        }
    }

    if (err.name === 'SequelizeDatabaseError' || err.name === 'SequelizeForeignKeyConstraintError') {
        status = 400
        response = { message: 'Invalid input' }
    }

    // Pesan aturan bisnis ditulis di controller, contoh: Group is already full
    if (err.name === 'BadRequest') {
        status = 400
        response = { message: err.message || 'Invalid input' }
    }

    // Error bawaan express: body JSON rusak, body terlalu besar, atau URL tidak valid
    if (err.status >= 400 && err.status < 500) {
        status = err.status
        response = { message: 'Invalid input' }
    }

    if (err.name === 'ImageRequired') {
        status = 400
        response = { message: 'Please upload an image' }
    }

    if (err.name === 'InvalidFileType') {
        status = 400
        response = { message: 'Only JPG, PNG, or WEBP images are allowed' }
    }

    if (err.name === 'MulterError') {
        status = 400
        response = { message: err.code === 'LIMIT_FILE_SIZE' ? 'Image size max 2 MB' : 'Invalid upload' }
    }

    // Cloudinary menolak file karena isinya bukan gambar
    if (err.http_code === 400) {
        status = 400
        response = { message: 'Image cannot be read, please upload another image' }
    }

    if (err.name === 'LoginError') {
        status = 401
        response = { message: 'invalid username or email or password' }
    }

    if (err.name === 'Unauthorized' || err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
        status = 401
        response = { message: 'Please login first' }
    }

    if (err.name === 'Forbidden') {
        status = 403
        response = { message: 'You dont have any access' }
    }

    if (err.name === 'NotFound') {
        status = 404
        response = { message: 'Data not found' }
    }

    if (status === 500) {
        console.log(err)
    }

    res.status(status).json(response)
}

module.exports = errorHandler
