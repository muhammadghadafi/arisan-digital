require('dotenv').config({ quiet: true })

// Cek env wajib sebelum app dan database dimuat
const requiredEnv = ['SECRET_KEY']

if (process.env.NODE_ENV === 'production') {
    requiredEnv.push('DATABASE_URL', 'CLIENT_URL', 'CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET')
}

const missingEnv = requiredEnv.filter((el) => !process.env[el])

if (missingEnv.length > 0) {
    console.log(`Missing env: ${missingEnv.join(', ')}. Check env-template.txt`)
    process.exit(1)
}

const http = require('http')
const app = require('../app')
const io = require('../utils/socket')
const { startReminder } = require('../services/reminderService')
const port = process.env.PORT || 3000

const server = http.createServer(app)

io.attach(server)
startReminder()

server.listen(port, () => {
    console.log(`http://localhost:${port}`)
})
