const { rateLimit, ipKeyGenerator } = require('express-rate-limit')

// Maksimal 10 kali salah login per 15 menit, dihitung per IP + email
// Jadi anggota yang memakai wifi yang sama tidak ikut terblokir
const rateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
        // Dipotong supaya email yang sangat panjang tidak memenuhi memori
        const email = String(req.body.email).toLowerCase().slice(0, 255)

        return `${ipKeyGenerator(req.ip)}-${email}`
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many login attempts, please try again in 15 minutes' }
})

module.exports = rateLimiter
