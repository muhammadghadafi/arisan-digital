const { Group, Membership, Round, User, sequelize } = require('../models')
const generateInviteCode = require('../helpers/generateInviteCode')
const io = require('../utils/socket')

class GroupController {
    // Grup yang diikuti user (admin otomatis jadi anggota grupnya sendiri)
    static async readGroup(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const memberships = await Membership.findAll({ where: { userId } })

            const groups = await Group.findAll({
                where: { id: memberships.map((el) => el.groupId) },
                attributes: { exclude: ['createdAt', 'updatedAt'] },
                include: { model: User, as: 'members', attributes: ['id', 'name'], through: { attributes: [] } },
                order: [['id', 'DESC']]
            })

            res.status(200).json({
                message: 'Success read groups',
                groups
            })
        } catch (err) {
            next(err)
        }
    }

    static async createGroup(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const { name, amount, period, totalSlot, startDate } = req.body

            const group = await sequelize.transaction(async (transaction) => {
                const newGroup = await Group.create({
                    name,
                    amount,
                    period,
                    totalSlot,
                    startDate,
                    inviteCode: generateInviteCode(),
                    adminId: userId
                }, { transaction })

                // Admin otomatis jadi anggota pertama
                await Membership.create({ userId, groupId: newGroup.id }, { transaction })

                return newGroup
            })

            io.in(`user-${userId}`).socketsJoin(`group-${group.id}`)

            delete group.dataValues.createdAt
            delete group.dataValues.updatedAt

            res.status(201).json({
                message: 'Success create new group',
                group
            })
        } catch (err) {
            next(err)
        }
    }

    static async joinGroup(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const { inviteCode } = req.body

            if (!inviteCode) {
                throw { name: 'BadRequest', message: 'Invite code is required' }
            }

            const group = await sequelize.transaction(async (transaction) => {
                // Baris grup dikunci supaya slot tidak kelebihan saat banyak yang join bersamaan
                const joinedGroup = await Group.findOne({
                    where: { inviteCode: String(inviteCode).toUpperCase() },
                    attributes: { exclude: ['createdAt', 'updatedAt'] },
                    lock: true,
                    transaction
                })

                if (!joinedGroup) {
                    throw { name: 'NotFound' }
                }

                const memberships = await Membership.findAll({ where: { groupId: joinedGroup.id }, transaction })

                if (memberships.some((el) => el.userId === userId)) {
                    throw { name: 'BadRequest', message: 'You already joined this group' }
                }

                if (joinedGroup.status !== 'open') {
                    throw { name: 'BadRequest', message: 'Group is not open anymore' }
                }

                if (memberships.length >= joinedGroup.totalSlot) {
                    throw { name: 'BadRequest', message: 'Group is already full' }
                }

                await Membership.create({ userId, groupId: joinedGroup.id }, { transaction })

                return joinedGroup
            })

            io.in(`user-${userId}`).socketsJoin(`group-${group.id}`)

            res.status(201).json({
                message: `Success join group ${group.name}`,
                group
            })
        } catch (err) {
            next(err)
        }
    }

    static async readGroupById(req, res, next) {
        try {
            const { userId } = req.loginInfo
            const { id, adminId } = req.group
            // Nomor HP anggota hanya untuk admin, dipakai menagih yang belum bayar
            const memberAttributes = adminId === userId ? ['id', 'name', 'phoneNumber'] : ['id', 'name']

            const group = await Group.findByPk(id, {
                attributes: { exclude: ['createdAt', 'updatedAt'] },
                include: [
                    { model: User, as: 'admin', attributes: ['id', 'name'] },
                    { model: User, as: 'members', attributes: memberAttributes, through: { attributes: [] } },
                    {
                        model: Round,
                        as: 'rounds',
                        attributes: ['id', 'roundNumber', 'dueDate', 'drawnAt'],
                        include: { model: User, as: 'winner', attributes: ['id', 'name'] }
                    }
                ],
                order: [
                    [{ model: User, as: 'members' }, 'name', 'ASC'],
                    [{ model: Round, as: 'rounds' }, 'roundNumber', 'ASC']
                ]
            })

            res.status(200).json({
                message: `Success read group with id ${id}`,
                group
            })
        } catch (err) {
            next(err)
        }
    }

    static async updateGroup(req, res, next) {
        try {
            const { id } = req.group
            const { name, amount, period, totalSlot, startDate } = req.body

            const group = await sequelize.transaction(async (transaction) => {
                const openGroup = await Group.findByPk(id, { lock: true, transaction })

                if (openGroup?.status !== 'open') {
                    throw { name: 'BadRequest', message: 'Group is not open anymore' }
                }

                const totalMember = await Membership.count({ where: { groupId: id }, transaction })

                if (totalSlot < totalMember) {
                    throw { name: 'BadRequest', message: 'Total slot cannot be less than total members' }
                }

                return await openGroup.update({ name, amount, period, totalSlot, startDate }, { transaction })
            })

            delete group.dataValues.createdAt
            delete group.dataValues.updatedAt

            res.status(200).json({
                message: `Success edit group with id ${id}`,
                group
            })
        } catch (err) {
            next(err)
        }
    }

    static async deleteGroup(req, res, next) {
        try {
            const { id } = req.group

            await sequelize.transaction(async (transaction) => {
                const openGroup = await Group.findByPk(id, { lock: true, transaction })

                if (openGroup?.status !== 'open') {
                    throw { name: 'BadRequest', message: 'Group is not open anymore' }
                }

                await openGroup.destroy({ transaction })
            })

            res.status(200).json({
                message: `Success delete group with id ${id}`
            })
        } catch (err) {
            next(err)
        }
    }

    static async deleteMember(req, res, next) {
        try {
            const { id } = req.group
            const { userId } = req.params

            const membership = await sequelize.transaction(async (transaction) => {
                const openGroup = await Group.findByPk(id, { lock: true, transaction })

                if (openGroup?.status !== 'open') {
                    throw { name: 'BadRequest', message: 'Group is not open anymore' }
                }

                const member = await Membership.findOne({ where: { groupId: id, userId }, transaction })

                if (!member) {
                    throw { name: 'NotFound' }
                }

                if (member.userId === openGroup.adminId) {
                    throw { name: 'BadRequest', message: 'Admin cannot be removed from the group' }
                }

                await member.destroy({ transaction })

                return member
            })

            io.in(`user-${membership.userId}`).socketsLeave(`group-${id}`)

            res.status(200).json({
                message: `Success delete member with id ${membership.userId}`
            })
        } catch (err) {
            next(err)
        }
    }

    // Mulai arisan: semua putaran dibuat sekaligus, putaran pertama jatuh tempo di startDate
    static async startGroup(req, res, next) {
        try {
            const { id } = req.group

            const { group, rounds } = await sequelize.transaction(async (transaction) => {
                const openGroup = await Group.findByPk(id, { lock: true, transaction })

                if (openGroup?.status !== 'open') {
                    throw { name: 'BadRequest', message: 'Group is not open anymore' }
                }

                const totalMember = await Membership.count({ where: { groupId: id }, transaction })

                if (totalMember !== openGroup.totalSlot) {
                    throw { name: 'BadRequest', message: 'Group members are not complete yet' }
                }

                // Validasi ulang di model: startDate bisa sudah lewat sejak grup dibuat
                await openGroup.validate({ fields: ['startDate'] })

                const [year, month, day] = openGroup.startDate.split('-').map(Number)
                const newRounds = []

                for (let i = 0; i < openGroup.totalSlot; i++) {
                    let dueDate = new Date(Date.UTC(year, month - 1, day + i * 7))

                    if (openGroup.period === 'monthly') {
                        // Mulai tanggal 31 → di bulan yang lebih pendek pakai tanggal terakhirnya
                        const lastDay = new Date(Date.UTC(year, month + i, 0)).getUTCDate()
                        dueDate = new Date(Date.UTC(year, month - 1 + i, Math.min(day, lastDay)))
                    }

                    newRounds.push({
                        groupId: id,
                        roundNumber: i + 1,
                        dueDate: dueDate.toISOString().slice(0, 10)
                    })
                }

                return {
                    rounds: await Round.bulkCreate(newRounds, { transaction }),
                    group: await openGroup.update({ status: 'running' }, { transaction })
                }
            })

            delete group.dataValues.createdAt
            delete group.dataValues.updatedAt

            res.status(200).json({
                message: `Success start group with id ${id}`,
                group,
                rounds: rounds.map(({ id, roundNumber, dueDate }) => ({ id, roundNumber, dueDate }))
            })
        } catch (err) {
            next(err)
        }
    }
}

module.exports = GroupController
