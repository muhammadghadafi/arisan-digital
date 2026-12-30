const { Group, Membership, User } = require('../models')

class PublicController {
    // Info singkat grup sebelum join, tanpa data anggota
    static async readGroupByInviteCode(req, res, next) {
        try {
            const { inviteCode } = req.params

            const group = await Group.findOne({
                where: { inviteCode: inviteCode.toUpperCase() },
                attributes: ['id', 'name', 'amount', 'period', 'totalSlot', 'status', 'startDate'],
                include: { model: User, as: 'admin', attributes: ['name'] }
            })

            if (!group) {
                throw { name: 'NotFound' }
            }

            const totalMember = await Membership.count({ where: { groupId: group.id } })

            res.status(200).json({
                message: `Success read group with invite code ${inviteCode.toUpperCase()}`,
                group,
                totalMember
            })
        } catch (err) {
            next(err)
        }
    }
}

module.exports = PublicController
