const express = require('express')
const router = express.Router()

const userRoutes = require('./userRoutes')
const publicRoutes = require('./publicRoutes')
const groupRoutes = require('./groupRoutes')
const roundRoutes = require('./roundRoutes')
const paymentRoutes = require('./paymentRoutes')

const authentication = require('../middlewares/authentication')

router.get('/', (req, res) => {
    res.status(200).json({ message: 'Arisan Digital API' })
})

router.use('/users', userRoutes)
router.use('/pub', publicRoutes)

router.use(authentication)

router.use('/groups', groupRoutes)
router.use('/rounds', roundRoutes)
router.use('/payments', paymentRoutes)

// Path yang tidak dikenal
router.use((req, res, next) => {
    next({ name: 'NotFound' })
})

module.exports = router
