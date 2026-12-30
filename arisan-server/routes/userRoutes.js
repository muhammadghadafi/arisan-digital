const express = require('express')
const router = express.Router()

const UserController = require('../controllers/userController')
const rateLimiter = require('../middlewares/rateLimiter')

router.post('/register', UserController.register)
router.post('/login', rateLimiter, UserController.login)

module.exports = router
