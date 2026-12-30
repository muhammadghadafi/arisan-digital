const bcrypt = require('bcryptjs')

const hash = (pass) => {
    const salt = bcrypt.genSaltSync(10)
    return bcrypt.hashSync(String(pass), salt)
}

const compare = (pass, hashedPass) => {
    return bcrypt.compareSync(String(pass), hashedPass)
}

module.exports = { hash, compare }
