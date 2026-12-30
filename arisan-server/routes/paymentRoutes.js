const express = require('express')
const router = express.Router()

const PaymentController = require('../controllers/paymentController')
const isGroupAdmin = require('../middlewares/isGroupAdmin')

router.patch('/:paymentId', isGroupAdmin, PaymentController.updatePayment)

module.exports = router
