const { Server } = require('socket.io')
const { verifyToken } = require('../helpers/jwt')
const { User, Membership } = require('../models')

// Dihubungkan ke server di bin/www.js (io.attach)
const io = new Server({
    cors: { origin: process.env.CLIENT_URL || '*' }
})

// Cek token sebelum terhubung, client mengirimnya lewat socket.auth = { token }
io.use(async (socket, next) => {
    try {
        const payload = verifyToken(socket.handshake.auth.token)
        const user = await User.findByPk(payload.id)

        if (!user) {
            throw { name: 'Unauthorized' }
        }

        const memberships = await Membership.findAll({ where: { userId: user.id } })

        socket.data.userId = user.id
        socket.data.groupIds = memberships.map((el) => el.groupId)

        next()
    } catch (err) {
        next(new Error('Please login first'))
    }
})

// Otomatis masuk ke room semua grup yang diikuti
io.on('connection', (socket) => {
    const { userId, groupIds } = socket.data

    socket.join(`user-${userId}`)
    groupIds.forEach((groupId) => socket.join(`group-${groupId}`))
})

module.exports = io
