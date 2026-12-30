const crypto = require('crypto')

// Tanpa huruf/angka yang mirip (0 O, 1 I L) supaya mudah diketik
const characters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

const generateInviteCode = () => {
    let inviteCode = ''

    for (let i = 0; i < 8; i++) {
        inviteCode += characters[crypto.randomInt(characters.length)]
    }

    return inviteCode
}

module.exports = generateInviteCode
