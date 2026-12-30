const { User } = require('../models')
const { compare } = require('../helpers/bcrypt')
const { signToken } = require('../helpers/jwt')

class UserController {
    static async register(req, res, next) {
        try {
            const { name, email, password, phoneNumber } = req.body

            const user = await User.create({ name, email, password, phoneNumber })

            res.status(201).json({
                message: 'Success register',
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    phoneNumber: user.phoneNumber
                }
            })
        } catch (err) {
            next(err)
        }
    }

    static async login(req, res, next) {
        try {
            const { email, password } = req.body

            if (!email || !password) {
                throw { name: 'BadRequest', message: 'Email and password are required' }
            }

            const user = await User.findOne({ where: { email: String(email).toLowerCase() } })

            if (!user || !compare(password, user.password)) {
                throw { name: 'LoginError' }
            }

            const access_token = signToken({ id: user.id })

            res.status(200).json({
                message: 'Success login',
                access_token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email
                }
            })
        } catch (err) {
            next(err)
        }
    }
}

module.exports = UserController
