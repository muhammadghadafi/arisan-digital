const { Group, Payment, Round } = require('../models')

// Hanya admin grup. Dipakai di /groups/:id, /rounds/:roundId, dan /payments/:paymentId
const isGroupAdmin = async (req, res, next) => {
    try {
        const { userId } = req.loginInfo
        const { id, roundId, paymentId } = req.params
        let groupId = id

        if (roundId) {
            const round = await Round.findByPk(roundId)

            if (!round) {
                throw { name: 'NotFound' }
            }

            req.round = round
            groupId = round.groupId
        }

        if (paymentId) {
            const payment = await Payment.findByPk(paymentId, {
                include: { model: Round, as: 'round' }
            })

            if (!payment) {
                throw { name: 'NotFound' }
            }

            req.payment = payment
            groupId = payment.round.groupId
        }

        const group = await Group.findByPk(groupId)

        if (!group) {
            throw { name: 'NotFound' }
        }

        if (group.adminId !== userId) {
            throw { name: 'Forbidden' }
        }

        req.group = group

        next()
    } catch (err) {
        next(err)
    }
}

module.exports = isGroupAdmin
