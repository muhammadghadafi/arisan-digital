const express = require('express')
const router = express.Router()

const RoundController = require('../controllers/roundController')
const PaymentController = require('../controllers/paymentController')
const isGroupMember = require('../middlewares/isGroupMember')
const isGroupAdmin = require('../middlewares/isGroupAdmin')
const uploadImage = require('../utils/multer')

router.get('/:roundId', isGroupMember, RoundController.readRoundById)
router.post('/:roundId/payments', isGroupMember, uploadImage, PaymentController.createPayment)
router.post('/:roundId/draw', isGroupAdmin, RoundController.drawRound)

module.exports = router
