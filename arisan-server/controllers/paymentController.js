const { Group, Payment, Round, sequelize } = require('../models')
const cloudinary = require('../utils/cloudinary')
const io = require('../utils/socket')
const { checkPaymentProof } = require('../services/aiService')

class PaymentController {
    static async createPayment(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const { id: groupId, amount } = req.group
            const roundId = req.round.id

            if (!req.file) {
                throw { name: 'ImageRequired' }
            }

            const oldPayment = await Payment.findOne({ where: { roundId, userId } })

            // Hanya bukti yang ditolak yang boleh diupload ulang
            if (oldPayment && oldPayment.status !== 'rejected') {
                throw { name: 'BadRequest', message: 'You already sent payment for this round' }
            }

            const [uploadedImage, aiNote] = await Promise.all([
                cloudinary.uploader.upload(req.file.buffer, {
                    folder: 'arisan',
                    allowed_formats: ['jpg', 'png', 'webp']
                }),
                checkPaymentProof(req.file, amount)
            ])

            const data = { proofUrl: uploadedImage.secure_url, aiNote, status: 'pending', amount }
            let payment

            if (oldPayment) {
                // Syarat status dicek lagi, siapa tahu admin mengubahnya selama proses upload
                const [, updatedPayments] = await Payment.update(data, {
                    where: { id: oldPayment.id, status: 'rejected' },
                    returning: true
                })
                payment = updatedPayments[0]
            } else {
                payment = await Payment.create({ ...data, roundId, userId })
            }

            if (!payment) {
                throw { name: 'BadRequest', message: 'You already sent payment for this round' }
            }

            io.to(`group-${groupId}`).emit('payment:updated', { groupId, roundId, paymentId: payment.id, userId, status: payment.status })

            delete payment.dataValues.createdAt
            delete payment.dataValues.updatedAt

            res.status(201).json({
                message: 'Success send payment proof',
                payment
            })
        } catch (err) {
            next(err)
        }
    }

    // Verifikasi admin, masih bisa diubah selama putarannya belum dikocok
    static async updatePayment(req, res, next) {
        try {
            const groupId = req.group.id
            const { id, roundId, userId } = req.payment
            const { status } = req.body

            if (!['verified', 'rejected'].includes(status)) {
                throw { name: 'BadRequest', message: 'Status must be verified or rejected' }
            }

            const payment = await sequelize.transaction(async (transaction) => {
                // Kunci yang sama dengan drawRound, supaya status tidak berubah di tengah kocokan
                await Group.findByPk(groupId, { lock: true, transaction })
                const round = await Round.findByPk(roundId, { transaction })

                if (round.winnerId) {
                    throw { name: 'BadRequest', message: 'Round is already drawn' }
                }

                const updatedPayment = await Payment.findByPk(id, {
                    attributes: { exclude: ['createdAt', 'updatedAt'] },
                    transaction
                })

                return await updatedPayment.update({ status }, { transaction })
            })

            delete payment.dataValues.updatedAt

            io.to(`group-${groupId}`).emit('payment:updated', { groupId, roundId, paymentId: id, userId, status })

            res.status(200).json({
                message: `Success edit payment with id ${id}`,
                payment
            })
        } catch (err) {
            next(err)
        }
    }
}

module.exports = PaymentController
