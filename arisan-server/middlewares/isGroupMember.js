const { Group, Membership, Round } = require('../models')

// Hanya anggota grup. Dipakai di /groups/:id dan /rounds/:roundId
const isGroupMember = async (req, res, next) => {
    try {
        const { userId } = req.loginInfo
        const { id, roundId } = req.params
        let groupId = id

        if (roundId) {
            const round = await Round.findByPk(roundId)

            if (!round) {
                throw { name: 'NotFound' }
            }

            req.round = round
            groupId = round.groupId
        }

        const group = await Group.findByPk(groupId)

        if (!group) {
            throw { name: 'NotFound' }
        }

        const membership = await Membership.findOne({ where: { groupId: group.id, userId } })

        if (!membership) {
            throw { name: 'Forbidden' }
        }

        req.group = group

        next()
    } catch (err) {
        next(err)
    }
}

module.exports = isGroupMember
