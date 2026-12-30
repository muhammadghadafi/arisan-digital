process.env.NODE_ENV = 'test'

const request = require('supertest')
const fs = require('fs')
const path = require('path')
const { Sequelize } = require('sequelize')
const app = require('../app')
const io = require('../utils/socket')
const { sequelize, Group, Payment, Round } = require('../models')
const { signToken } = require('../helpers/jwt')

// Mengosongkan database test lalu isi ulang dari seeder
const seeders = fs.readdirSync(path.join(__dirname, '../seeders')).sort().map((el) => require(`../seeders/${el}`))

// Grup 1: admin user 1, anggota 1-5, sudah menang user 3 dan 5
const adminToken = signToken({ id: 1 })
const memberToken = signToken({ id: 2 })

let emit

beforeAll(async () => {
    const queryInterface = sequelize.getQueryInterface()

    for (const seeder of [...seeders].reverse()) {
        await seeder.down(queryInterface, Sequelize)
    }

    for (const seeder of seeders) {
        await seeder.up(queryInterface, Sequelize)
    }

    // Buka semua koneksi database dulu, supaya request bersamaan benar-benar berebut
    await Promise.all([1, 2, 3, 4, 5].map(() => sequelize.query('SELECT pg_sleep(0.1)')))
})

beforeEach(() => {
    emit = jest.fn()
    jest.spyOn(io, 'to').mockReturnValue({ emit })
})

afterEach(() => {
    jest.restoreAllMocks()
})

afterAll(async () => {
    await sequelize.close()
})

describe('GET /rounds/:id', () => {
    test('admin sees dashboard and every payment proof', async () => {
        const response = await request(app).get('/rounds/3').set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.round).toMatchObject({ id: 3, groupId: 1, roundNumber: 3, dueDate: '2027-01-10', winner: null })
        expect(response.body.round.payments).toHaveLength(5)
        response.body.round.payments.forEach((el) => {
            expect(el).toHaveProperty('proofUrl')
            expect(el).toHaveProperty('aiNote')
        })
        // 4 verified, 1 pending
        expect(response.body.dashboard).toEqual({ totalCollected: 400000, totalTarget: 500000, unpaidMembers: [] })
    })

    test('unpaid members include the one with a rejected proof', async () => {
        const response = await request(app).get('/rounds/6').set('Authorization', `Bearer ${memberToken}`)

        expect(response.status).toBe(200)
        expect(response.body.dashboard.totalCollected).toBe(50000)
        expect(response.body.dashboard.totalTarget).toBe(200000)
        expect(response.body.dashboard.unpaidMembers.map((el) => el.id).sort()).toEqual([3, 6, 7])
    })

    test('member only sees their own payment proof', async () => {
        const response = await request(app).get('/rounds/6').set('Authorization', `Bearer ${signToken({ id: 3 })}`)
        const [otherPayment, ownPayment] = response.body.round.payments

        expect(response.status).toBe(200)
        expect(otherPayment).toEqual({ id: 16, userId: 2, amount: 50000, status: 'verified', user: { id: 2, name: 'Budi Santoso' } })
        expect(ownPayment).toMatchObject({ id: 17, userId: 3, status: 'rejected', proofUrl: expect.any(String), aiNote: expect.any(String) })
    })

    test.each([
        ['not a member', '/rounds/6', 403],
        ['round does not exist', '/rounds/999', 404],
        ['id is text', '/rounds/abc', 400]
    ])('%s → error', async (label, url, status) => {
        const response = await request(app).get(url).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(status)
    })
})

describe('POST /rounds/:id/draw', () => {
    test.each([
        ['a payment is still pending', 3, 'All payments must be verified first'],
        ['previous round is not drawn', 4, 'Previous round is not drawn yet'],
        ['round is already drawn', 1, 'Round is already drawn']
    ])('%s → 400 and nothing is emitted', async (label, roundId, message) => {
        const response = await request(app).post(`/rounds/${roundId}/draw`).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe(message)
        expect(emit).not.toHaveBeenCalled()
    })

    test('member who is not admin → 403', async () => {
        const response = await request(app).post('/rounds/3/draw').set('Authorization', `Bearer ${memberToken}`)

        expect(response.status).toBe(403)
    })

    // Path tidak peka huruf besar/kecil, jadi hak akses harus tetap dicek ke grup milik putaran itu
    test('admin of another group cannot draw, even with different path case → 403', async () => {
        const response = await request(app).post('/ROUNDS/6/DRAW').set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(403)
    })

    test('two draws at the same time → only one winner, never a previous winner', async () => {
        await Payment.update({ status: 'verified' }, { where: { id: 15 } })

        const responses = await Promise.all([1, 2].map(() => {
            return request(app).post('/rounds/3/draw').set('Authorization', `Bearer ${adminToken}`)
        }))
        const success = responses.find((el) => el.status === 200)

        expect(responses.map((el) => el.status).sort()).toEqual([200, 400])
        expect(success.body.round).toEqual({ id: 3, roundNumber: 3, drawnAt: expect.any(String), winner: expect.any(Object) })
        expect([1, 2, 4]).toContain(success.body.round.winner.id)

        const round = await Round.findByPk(3)
        expect(round.winnerId).toBe(success.body.round.winner.id)

        // Semua anggota menerima animasi dulu, baru hasilnya
        expect(io.to).toHaveBeenCalledWith('group-1')
        expect(emit.mock.calls.map((el) => el[0])).toEqual(['draw:start', 'draw:result'])
        expect(emit.mock.calls[0][1].candidates).toHaveLength(3)
        expect(emit.mock.calls[1][1]).toMatchObject({ groupId: 1, roundId: 3, roundNumber: 3 })
    })

    test('until the last round: every member wins once and the group is finished', async () => {
        for (const roundId of [4, 5]) {
            await Payment.bulkCreate([1, 2, 3, 4, 5].map((userId) => ({
                roundId,
                userId,
                amount: 100000,
                proofUrl: 'https://example.com/bukti.jpg',
                status: 'verified'
            })))

            const groupBefore = await Group.findByPk(1)
            const response = await request(app).post(`/rounds/${roundId}/draw`).set('Authorization', `Bearer ${adminToken}`)

            expect(groupBefore.status).toBe('running')
            expect(response.status).toBe(200)
        }

        const rounds = await Round.findAll({ where: { groupId: 1 } })
        const group = await Group.findByPk(1)

        expect(rounds.map((el) => el.winnerId).sort()).toEqual([1, 2, 3, 4, 5])
        expect(group.status).toBe('finished')
    })
})
