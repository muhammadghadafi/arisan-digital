const crypto = require('crypto')
const { Op } = require('sequelize')
const { Group, Payment, Round, User, sequelize } = require('../models')
const io = require('../utils/socket')

// Jeda antara draw:start dan draw:result, supaya animasi kocokan selesai bersamaan di semua layar
const drawDelay = process.env.NODE_ENV === 'test' ? 0 : 4000

class RoundController {
    // Detail putaran + dashboard (total terkumpul, siapa belum bayar)
    static async readRoundById(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const { group } = req

            const round = await Round.findByPk(req.round.id, {
                attributes: { exclude: ['winnerId', 'createdAt', 'updatedAt'] },
                include: [
                    { model: User, as: 'winner', attributes: ['id', 'name'] },
                    {
                        model: Payment,
                        as: 'payments',
                        attributes: { exclude: ['roundId', 'createdAt', 'updatedAt'] },
                        include: { model: User, as: 'user', attributes: ['id', 'name'] }
                    }
                ],
                order: [[{ model: Payment, as: 'payments' }, 'id', 'ASC']]
            })

            const members = await group.getMembers({ attributes: ['id', 'name'], joinTableAttributes: [] })
            const verifiedPayments = round.payments.filter((el) => el.status === 'verified')
            // Bukti yang ditolak dianggap belum bayar
            const paidUserIds = round.payments.filter((el) => el.status !== 'rejected').map((el) => el.userId)

            const dashboard = {
                totalCollected: verifiedPayments.reduce((total, el) => total + el.amount, 0),
                totalTarget: group.amount * group.totalSlot,
                unpaidMembers: members.filter((el) => !paidUserIds.includes(el.id))
            }

            // Bukti transfer berisi data rekening, jadi hanya terlihat oleh admin dan pemiliknya
            if (group.adminId !== userId) {
                round.payments.forEach((el) => {
                    if (el.userId !== userId) {
                        delete el.dataValues.proofUrl
                        delete el.dataValues.aiNote
                    }
                })
            }

            res.status(200).json({
                message: `Success read round with id ${round.id}`,
                round,
                dashboard
            })
        } catch (err) {
            next(err)
        }
    }

    static async drawRound(req, res, next) {
        try {
            const groupId = req.group.id
            const roundId = req.round.id

            const { round, winner, candidates } = await sequelize.transaction(async (transaction) => {
                // Baris grup dikunci supaya satu putaran tidak bisa dikocok dua kali
                const group = await Group.findByPk(groupId, { lock: true, transaction })
                const currentRound = await Round.findByPk(roundId, { transaction })

                if (currentRound.winnerId) {
                    throw { name: 'BadRequest', message: 'Round is already drawn' }
                }

                const previousRound = await Round.findOne({
                    where: { groupId, winnerId: null, roundNumber: { [Op.lt]: currentRound.roundNumber } },
                    transaction
                })

                if (previousRound) {
                    throw { name: 'BadRequest', message: 'Previous round is not drawn yet' }
                }

                const totalVerified = await Payment.count({ where: { roundId, status: 'verified' }, transaction })

                if (totalVerified < group.totalSlot) {
                    throw { name: 'BadRequest', message: 'All payments must be verified first' }
                }

                // Diacak dari anggota yang belum pernah menang
                const members = await group.getMembers({ attributes: ['id', 'name'], joinTableAttributes: [], transaction })
                const drawnRounds = await Round.findAll({ where: { groupId, winnerId: { [Op.ne]: null } }, transaction })
                const winnerIds = drawnRounds.map((el) => el.winnerId)
                const candidates = members.filter((el) => !winnerIds.includes(el.id))
                const winner = candidates[crypto.randomInt(candidates.length)]

                await currentRound.update({ winnerId: winner.id, drawnAt: new Date() }, { transaction })

                // Kandidat tinggal satu = putaran terakhir
                if (candidates.length === 1) {
                    await group.update({ status: 'finished' }, { transaction })
                }

                return { round: currentRound, winner, candidates }
            })

            const { roundNumber, drawnAt } = round

            // Pemenang sudah tersimpan, tinggal ditampilkan bersamaan ke semua anggota
            io.to(`group-${groupId}`).emit('draw:start', { groupId, roundId, roundNumber, candidates })
            await new Promise((resolve) => setTimeout(resolve, drawDelay))
            io.to(`group-${groupId}`).emit('draw:result', { groupId, roundId, roundNumber, winner })

            res.status(200).json({
                message: `Success draw round with id ${roundId}`,
                round: { id: roundId, roundNumber, drawnAt, winner }
            })
        } catch (err) {
            next(err)
        }
    }
}

module.exports = RoundController
