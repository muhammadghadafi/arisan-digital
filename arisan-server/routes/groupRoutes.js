const express = require('express')
const router = express.Router()

const GroupController = require('../controllers/groupController')
const isGroupMember = require('../middlewares/isGroupMember')
const isGroupAdmin = require('../middlewares/isGroupAdmin')

router.get('/', GroupController.readGroup)
router.post('/', GroupController.createGroup)
router.post('/join', GroupController.joinGroup)
router.get('/:id', isGroupMember, GroupController.readGroupById)
router.put('/:id', isGroupAdmin, GroupController.updateGroup)
router.delete('/:id', isGroupAdmin, GroupController.deleteGroup)
router.delete('/:id/members/:userId', isGroupAdmin, GroupController.deleteMember)
router.patch('/:id/start', isGroupAdmin, GroupController.startGroup)

module.exports = router
