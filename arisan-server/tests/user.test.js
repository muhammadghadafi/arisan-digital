process.env.NODE_ENV = 'test'

const request = require('supertest')
const fs = require('fs')
const path = require('path')
const jwt = require('jsonwebtoken')
const { Sequelize } = require('sequelize')
const app = require('../app')
const { sequelize, User } = require('../models')
const { signToken } = require('../helpers/jwt')

// Mengosongkan database test lalu isi ulang dari seeder
const seeders = fs.readdirSync(path.join(__dirname, '../seeders')).sort().map((el) => require(`../seeders/${el}`))

beforeAll(async () => {
    const queryInterface = sequelize.getQueryInterface()

    for (const seeder of [...seeders].reverse()) {
        await seeder.down(queryInterface, Sequelize)
    }

    for (const seeder of seeders) {
        await seeder.up(queryInterface, Sequelize)
    }
})

afterAll(async () => {
    await sequelize.close()
})

const newUser = {
    name: 'Putra Wibowo',
    email: 'Putra@Mail.com',
    password: 'rahasia123',
    phoneNumber: '081234567890'
}

describe('POST /users/register', () => {
    test('success, email saved in lowercase, password never returned', async () => {
        const response = await request(app).post('/users/register').send(newUser)

        expect(response.status).toBe(201)
        expect(response.body.message).toBe('Success register')
        expect(response.body.user).toEqual({
            id: expect.any(Number),
            name: 'Putra Wibowo',
            email: 'putra@mail.com',
            phoneNumber: '081234567890'
        })

        const user = await User.findByPk(response.body.user.id)
        expect(user.password).not.toBe(newUser.password)
    })

    test('id from body is ignored', async () => {
        const response = await request(app).post('/users/register').send({ ...newUser, id: 999, email: 'lain@mail.com' })

        expect(response.status).toBe(201)
        expect(response.body.user.id).not.toBe(999)
    })

    test('email already taken (different letter case) → 400', async () => {
        const response = await request(app).post('/users/register').send({ ...newUser, email: 'PUTRA@mail.com' })

        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual([{ field: 'email', message: 'Email already taken' }])
    })

    test('empty body → 400 with every required field', async () => {
        const response = await request(app).post('/users/register').send({})

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Validation error')
        expect(response.body.errors.map((el) => el.message)).toEqual([
            'Name is required',
            'Email is required',
            'Password is required',
            'Phone number is required'
        ])
    })

    test('request without any body → 400, not 500', async () => {
        const response = await request(app).post('/users/register')

        expect(response.status).toBe(400)
    })

    test.each([
        ['email', 'bukan-email', 'Invalid email format'],
        ['password', '1234567', 'Password must be 8 to 72 characters'],
        ['phoneNumber', '0812-abc', 'Invalid phone number format']
    ])('invalid %s → 400', async (field, value, message) => {
        const response = await request(app).post('/users/register').send({ ...newUser, email: 'baru@mail.com', [field]: value })

        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual([{ field, message }])
    })

    test('object as value → 400, not 500', async () => {
        const response = await request(app).post('/users/register').send({ ...newUser, email: { $gt: '' }, password: { a: 1 } })

        expect(response.status).toBe(400)
    })

    test('password as number can be used to login as text', async () => {
        const registerResponse = await request(app).post('/users/register').send({ ...newUser, email: 'angka@mail.com', password: 1234567890 })
        const loginResponse = await request(app).post('/users/login').send({ email: 'angka@mail.com', password: '1234567890' })

        expect(registerResponse.status).toBe(201)
        expect(loginResponse.status).toBe(200)
    })
})

describe('POST /users/login', () => {
    test('success, email is not case sensitive', async () => {
        const response = await request(app).post('/users/login').send({ email: 'Admin@demo.com', password: 'admin12345' })

        expect(response.status).toBe(200)
        expect(response.body).toEqual({
            message: 'Success login',
            access_token: expect.any(String),
            user: { id: 1, name: 'Rina Marlina', email: 'admin@demo.com' }
        })
        expect(jwt.decode(response.body.access_token)).toHaveProperty('exp')
    })

    test('wrong email and wrong password give the same message → 401', async () => {
        const wrongEmail = await request(app).post('/users/login').send({ email: 'tidakada@demo.com', password: 'admin12345' })
        const wrongPassword = await request(app).post('/users/login').send({ email: 'admin@demo.com', password: 'salahsekali' })

        expect(wrongEmail.status).toBe(401)
        expect(wrongPassword.status).toBe(401)
        expect(wrongEmail.body).toEqual(wrongPassword.body)
    })

    test('empty body → 400', async () => {
        const response = await request(app).post('/users/login').send({})

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Email and password are required')
    })

    test('object as value → 401, not 500', async () => {
        const response = await request(app).post('/users/login').send({ email: { $gt: '' }, password: { $gt: '' } })

        expect(response.status).toBe(401)
    })
})

describe('login attempts limit', () => {
    const login = (email, password) => request(app).post('/users/login').send({ email, password })

    test('10 wrong passwords → the 11th is blocked even with the correct password', async () => {
        for (let i = 0; i < 10; i++) {
            // Huruf besar/kecil tidak bisa dipakai untuk mengakali batas
            const response = await login(i % 2 ? 'SITI@demo.com' : 'siti@demo.com', 'salahsekali')
            expect(response.status).toBe(401)
        }

        const blocked = await login('siti@demo.com', 'anggota12345')

        expect(blocked.status).toBe(429)
        expect(blocked.body).toEqual({ message: 'Too many login attempts, please try again in 15 minutes' })
    })

    test('another member on the same wifi can still login', async () => {
        const response = await login('dewi@demo.com', 'anggota12345')

        expect(response.status).toBe(200)
    })

    test('successful logins are not counted', async () => {
        for (let i = 0; i < 12; i++) {
            const response = await login('agus@demo.com', 'anggota12345')
            expect(response.status).toBe(200)
        }
    })
})

describe('authentication', () => {
    test.each([
        ['no token', undefined],
        ['not a Bearer token', 'Basic abc'],
        ['random token', 'Bearer abc.def.ghi'],
        ['token signed with another secret', `Bearer ${jwt.sign({ id: 1 }, 'secret-lain')}`],
        ['expired token', `Bearer ${jwt.sign({ id: 1 }, process.env.SECRET_KEY, { expiresIn: -10 })}`],
        ['token of a deleted user', `Bearer ${signToken({ id: 999 })}`]
    ])('%s → 401', async (label, authorization) => {
        const req = request(app).get('/groups')

        if (authorization) {
            req.set('Authorization', authorization)
        }

        const response = await req

        expect(response.status).toBe(401)
        expect(response.body).toEqual({ message: 'Please login first' })
    })
})
