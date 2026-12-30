require('dotenv').config({ quiet: true })

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const app = express()

const router = require('./routes')
const errorHandler = require('./middlewares/errorHandler')

// Supaya IP asli terbaca di belakang proxy hosting (untuk batas percobaan login)
app.set('trust proxy', 1)

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_URL || '*' }))

if (process.env.NODE_ENV !== 'test') {
    app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
}

app.use(express.urlencoded({ extended: true }))
app.use(express.json())

// Di Express 5, req.body undefined kalau request tidak membawa body
app.use((req, res, next) => {
    req.body = req.body || {}
    next()
})

app.use(router)

app.use(errorHandler)

module.exports = app
