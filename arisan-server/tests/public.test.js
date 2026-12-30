process.env.NODE_ENV = 'test'

const request = require('supertest')
const fs = require('fs')
const path = require('path')
const { Sequelize } = require('sequelize')
const app = require('../app')
const { sequelize } = require('../models')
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

describe('GET /', () => {
    test('API is running', async () => {
        const response = await request(app).get('/')

        expect(response.status).toBe(200)
        expect(response.body).toEqual({ message: 'Arisan Digital API' })
        // Header keamanan dari helmet
        expect(response.headers).toHaveProperty('x-content-type-options', 'nosniff')
        expect(response.headers).not.toHaveProperty('x-powered-by')
    })
})

describe('GET /pub/groups/:inviteCode', () => {
    test('success without login, invite code is not case sensitive, no member data', async () => {
        const response = await request(app).get('/pub/groups/keluarga')

        expect(response.status).toBe(200)
        expect(response.body).toEqual({
            message: 'Success read group with invite code KELUARGA',
            group: {
                id: 3,
                name: 'Arisan Keluarga Besar',
                amount: 250000,
                period: 'monthly',
                totalSlot: 6,
                status: 'open',
                startDate: '2027-06-01',
                admin: { name: 'Rina Marlina' }
            },
            totalMember: 3
        })
    })

    test('unknown invite code → 404', async () => {
        const response = await request(app).get('/pub/groups/TIDAKADA')

        expect(response.status).toBe(404)
        expect(response.body).toEqual({ message: 'Data not found' })
    })
})

describe('broken requests', () => {
    test('broken JSON → 400', async () => {
        const response = await request(app).post('/users/login').set('Content-Type', 'application/json').send('{"email":')

        expect(response.status).toBe(400)
        expect(response.body).toEqual({ message: 'Invalid input' })
    })

    test('body too large → 413', async () => {
        const response = await request(app).post('/users/login').send({ email: 'a'.repeat(200000) })

        expect(response.status).toBe(413)
    })

    test('broken URL → 400', async () => {
        const response = await request(app).get('/pub/groups/%E0%A4%A')

        expect(response.status).toBe(400)
    })

    test('unknown path → 401 without token, 404 with token', async () => {
        const withoutToken = await request(app).get('/tidak-ada')
        const withToken = await request(app).get('/tidak-ada').set('Authorization', `Bearer ${signToken({ id: 1 })}`)

        expect(withoutToken.status).toBe(401)
        expect(withToken.status).toBe(404)
        expect(withToken.body).toEqual({ message: 'Data not found' })
    })
})
