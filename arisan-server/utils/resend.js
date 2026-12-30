const { Resend } = require('resend')

// Dibuat hanya kalau key Resend sudah diisi di .env
let resend = null

if (process.env.RESEND_API_KEY) {
    resend = new Resend(process.env.RESEND_API_KEY)
}

module.exports = resend
