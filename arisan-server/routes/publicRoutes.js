const express = require('express')
const router = express.Router()

const PublicController = require('../controllers/publicController')

router.get('/groups/:inviteCode', PublicController.readGroupByInviteCode)

module.exports = router
