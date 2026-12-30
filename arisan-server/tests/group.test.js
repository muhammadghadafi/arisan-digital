process.env.NODE_ENV = 'test'

const request = require('supertest')
const fs = require('fs')
const path = require('path')
const { Sequelize } = require('sequelize')
const app = require('../app')
const io = require('../utils/socket')
const { sequelize, Group, Membership, Round } = require('../models')
const { signToken } = require('../helpers/jwt')

// Mengosongkan database test lalu isi ulang dari seeder
const seeders = fs.readdirSync(path.join(__dirname, '../seeders')).sort().map((el) => require(`../seeders/${el}`))

const adminToken = signToken({ id: 1 })
const memberToken = signToken({ id: 2 })
const outsiderToken = signToken({ id: 8 })

const newGroup = {
    name: 'Arisan Alumni',
    amount: 200000,
    period: 'monthly',
    totalSlot: 3,
    startDate: '2099-01-31'
}

// Membuat grup baru dengan anggota tertentu (user 1 jadi admin)
const createGroup = async (data = {}, memberIds = []) => {
    const response = await request(app).post('/groups').set('Authorization', `Bearer ${adminToken}`).send({ ...newGroup, ...data })
    const { group } = response.body

    await Membership.bulkCreate(memberIds.map((userId) => ({ userId, groupId: group.id })))

    return group
}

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

afterAll(async () => {
    await sequelize.close()
})

describe('GET /groups', () => {
    test('only shows groups the user joined', async () => {
        const response = await request(app).get('/groups').set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.groups.map((el) => el.id)).toEqual([3, 1])
        expect(response.body.groups[1].members).toHaveLength(5)
        expect(JSON.stringify(response.body)).not.toContain('password')
        expect(JSON.stringify(response.body)).not.toContain('phoneNumber')
    })
})

describe('POST /groups', () => {
    test('success, creator becomes admin and first member', async () => {
        const response = await request(app).post('/groups').set('Authorization', `Bearer ${memberToken}`).send(newGroup)

        expect(response.status).toBe(201)
        expect(response.body.group).toEqual({
            id: expect.any(Number),
            ...newGroup,
            status: 'open',
            inviteCode: expect.stringMatching(/^[A-Z2-9]{8}$/),
            adminId: 2
        })

        const memberships = await Membership.findAll({ where: { groupId: response.body.group.id } })
        expect(memberships.map((el) => el.userId)).toEqual([2])
    })

    test('adminId, status, and inviteCode from body are ignored', async () => {
        const response = await request(app)
            .post('/groups')
            .set('Authorization', `Bearer ${memberToken}`)
            .send({ ...newGroup, adminId: 1, status: 'finished', inviteCode: 'HACKED' })

        expect(response.status).toBe(201)
        expect(response.body.group).toMatchObject({ adminId: 2, status: 'open' })
        expect(response.body.group.inviteCode).not.toBe('HACKED')
    })

    test('empty body → 400 with every required field', async () => {
        const response = await request(app).post('/groups').set('Authorization', `Bearer ${memberToken}`).send({})

        expect(response.status).toBe(400)
        expect(response.body.errors.map((el) => el.field).sort()).toEqual(['amount', 'name', 'period', 'startDate', 'totalSlot'])
    })

    test.each([
        ['amount', -5000, 'Amount must be at least 1000'],
        ['amount', 'seratus', 'Amount must be a number'],
        ['period', 'daily', 'Period must be weekly or monthly'],
        ['totalSlot', 1, 'Total slot must be at least 2'],
        ['startDate', '2020-01-01', 'Start date cannot be in the past'],
        ['startDate', '2099-02-31', 'Invalid start date']
    ])('%s = %s → 400', async (field, value, message) => {
        const response = await request(app).post('/groups').set('Authorization', `Bearer ${memberToken}`).send({ ...newGroup, [field]: value })

        expect(response.status).toBe(400)
        expect(response.body.errors.map((el) => el.message)).toContain(message)
    })
})

describe('POST /groups/join', () => {
    test('success, invite code is not case sensitive', async () => {
        const response = await request(app).post('/groups/join').set('Authorization', `Bearer ${memberToken}`).send({ inviteCode: 'keluarga' })

        expect(response.status).toBe(201)
        expect(response.body.message).toBe('Success join group Arisan Keluarga Besar')
        expect(await Membership.count({ where: { groupId: 3, userId: 2 } })).toBe(1)
    })

    test('join twice → 400', async () => {
        const response = await request(app).post('/groups/join').set('Authorization', `Bearer ${memberToken}`).send({ inviteCode: 'KELUARGA' })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('You already joined this group')
    })

    test('group already running → 400', async () => {
        const response = await request(app).post('/groups/join').set('Authorization', `Bearer ${outsiderToken}`).send({ inviteCode: 'RTLMAJYA' })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Group is not open anymore')
    })

    test('unknown invite code → 404, empty → 400', async () => {
        const unknown = await request(app).post('/groups/join').set('Authorization', `Bearer ${memberToken}`).send({ inviteCode: 'TIDAKADA' })
        const empty = await request(app).post('/groups/join').set('Authorization', `Bearer ${memberToken}`).send({})

        expect(unknown.status).toBe(404)
        expect(empty.status).toBe(400)
        expect(empty.body.message).toBe('Invite code is required')
    })

    test('7 users join at the same time, only 2 slots left → only 2 succeed', async () => {
        const group = await createGroup({ totalSlot: 3 })

        const responses = await Promise.all([2, 3, 4, 5, 6, 7, 8].map((userId) => {
            return request(app).post('/groups/join').set('Authorization', `Bearer ${signToken({ id: userId })}`).send({ inviteCode: group.inviteCode })
        }))

        expect(responses.filter((el) => el.status === 201)).toHaveLength(2)
        expect(responses.filter((el) => el.body.message === 'Group is already full')).toHaveLength(5)
        expect(await Membership.count({ where: { groupId: group.id } })).toBe(3)
    })
})

describe('GET /groups/:id', () => {
    test('member sees detail without phone numbers', async () => {
        const response = await request(app).get('/groups/1').set('Authorization', `Bearer ${memberToken}`)

        expect(response.status).toBe(200)
        expect(response.body.group).toMatchObject({ id: 1, name: 'Arisan RT 05', status: 'running', admin: { id: 1, name: 'Rina Marlina' } })
        expect(response.body.group.members).toHaveLength(5)
        expect(response.body.group.members[0]).toEqual({ id: 4, name: 'Agus Wijaya' })
        expect(response.body.group.rounds.map((el) => el.roundNumber)).toEqual([1, 2, 3, 4, 5])
        expect(response.body.group.rounds[0].winner).toEqual({ id: 3, name: 'Siti Rahmawati' })
        expect(response.body.group.rounds[2].winner).toBeNull()
    })

    test('admin also sees phone numbers', async () => {
        const response = await request(app).get('/groups/1').set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.group.members[0]).toEqual({ id: 4, name: 'Agus Wijaya', phoneNumber: '081200000004' })
        expect(JSON.stringify(response.body)).not.toContain('password')
    })

    test.each([
        ['not a member', '/groups/2', 403],
        ['group does not exist', '/groups/999', 404],
        ['id is text', '/groups/abc', 400],
        ['id is too big', '/groups/99999999999', 400]
    ])('%s → error', async (label, url, status) => {
        const response = await request(app).get(url).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(status)
    })
})

describe('PUT /groups/:id', () => {
    test('admin edits an open group', async () => {
        const group = await createGroup()
        const response = await request(app)
            .put(`/groups/${group.id}`)
            .set('Authorization', `Bearer ${adminToken}`)
            .send({ ...newGroup, name: 'Arisan Alumni 2010', period: 'weekly', inviteCode: 'HACKED', status: 'finished' })

        expect(response.status).toBe(200)
        expect(response.body.group).toMatchObject({ name: 'Arisan Alumni 2010', period: 'weekly', inviteCode: group.inviteCode, status: 'open' })
    })

    test('member who is not admin → 403', async () => {
        const response = await request(app).put('/groups/3').set('Authorization', `Bearer ${memberToken}`).send(newGroup)

        expect(response.status).toBe(403)
    })

    test('group already running → 400', async () => {
        const response = await request(app).put('/groups/1').set('Authorization', `Bearer ${adminToken}`).send(newGroup)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Group is not open anymore')
    })

    test('total slot less than current members → 400', async () => {
        const group = await createGroup({}, [2, 3])
        const response = await request(app).put(`/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`).send({ ...newGroup, totalSlot: 2 })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Total slot cannot be less than total members')
    })

    test('fields that are not sent stay the same', async () => {
        const group = await createGroup()
        const response = await request(app).put(`/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`).send({ name: 'Nama Baru' })

        expect(response.status).toBe(200)
        expect(response.body.group).toMatchObject({ ...newGroup, name: 'Nama Baru' })
    })

    test('empty name → 400', async () => {
        const response = await request(app).put('/groups/3').set('Authorization', `Bearer ${adminToken}`).send({ ...newGroup, totalSlot: 6, name: '' })

        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual([{ field: 'name', message: 'Name is required' }])
    })
})

describe('DELETE /groups/:id/members/:userId', () => {
    test('admin removes a member, their socket leaves the room', async () => {
        const group = await createGroup({}, [2, 3])
        const socketsLeave = jest.fn()
        const spy = jest.spyOn(io, 'in').mockReturnValue({ socketsLeave })

        const response = await request(app).delete(`/groups/${group.id}/members/3`).set('Authorization', `Bearer ${adminToken}`)
        spy.mockRestore()

        expect(response.status).toBe(200)
        expect(response.body.message).toBe('Success delete member with id 3')
        expect(await Membership.count({ where: { groupId: group.id, userId: 3 } })).toBe(0)
        expect(socketsLeave).toHaveBeenCalledWith(`group-${group.id}`)
    })

    test.each([
        ['admin removes themself', '/groups/3/members/1', adminToken, 400],
        ['user is not in the group', '/groups/3/members/7', adminToken, 404],
        ['group already running', '/groups/1/members/2', adminToken, 400],
        ['not the admin', '/groups/3/members/4', memberToken, 403],
        ['userId is text', '/groups/3/members/abc', adminToken, 400]
    ])('%s → error', async (label, url, token, status) => {
        const response = await request(app).delete(url).set('Authorization', `Bearer ${token}`)

        expect(response.status).toBe(status)
    })
})

describe('PATCH /groups/:id/start', () => {
    test('monthly from the 31st, shorter months use their last day', async () => {
        const group = await createGroup({ startDate: '2099-01-31' }, [2, 3])
        const response = await request(app).patch(`/groups/${group.id}/start`).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.group.status).toBe('running')
        expect(response.body.rounds).toEqual([
            { id: expect.any(Number), roundNumber: 1, dueDate: '2099-01-31' },
            { id: expect.any(Number), roundNumber: 2, dueDate: '2099-02-28' },
            { id: expect.any(Number), roundNumber: 3, dueDate: '2099-03-31' }
        ])
        expect(await Round.count({ where: { groupId: group.id } })).toBe(3)
    })

    test('weekly, across the year', async () => {
        const group = await createGroup({ period: 'weekly', startDate: '2098-12-25' }, [2, 3])
        const response = await request(app).patch(`/groups/${group.id}/start`).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.rounds.map((el) => el.dueDate)).toEqual(['2098-12-25', '2099-01-01', '2099-01-08'])
    })

    test('start twice at the same time → rounds are only created once', async () => {
        const group = await createGroup({}, [2, 3])
        const responses = await Promise.all([1, 2].map(() => {
            return request(app).patch(`/groups/${group.id}/start`).set('Authorization', `Bearer ${adminToken}`)
        }))

        expect(responses.map((el) => el.status).sort()).toEqual([200, 400])
        expect(await Round.count({ where: { groupId: group.id } })).toBe(3)
    })

    test('members are not complete → 400', async () => {
        const response = await request(app).patch('/groups/3/start').set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Group members are not complete yet')
    })

    test('start date has passed since the group was created → 400', async () => {
        const group = await createGroup({}, [2, 3])
        await Group.update({ startDate: '2020-01-01' }, { where: { id: group.id }, validate: false })
        const response = await request(app).patch(`/groups/${group.id}/start`).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(400)
        expect(response.body.errors).toEqual([{ field: 'startDate', message: 'Start date cannot be in the past' }])
        expect(await Round.count({ where: { groupId: group.id } })).toBe(0)
    })

    test('not the admin → 403', async () => {
        const response = await request(app).patch('/groups/3/start').set('Authorization', `Bearer ${memberToken}`)

        expect(response.status).toBe(403)
    })
})

describe('DELETE /groups/:id', () => {
    test('admin deletes an open group, memberships are deleted too', async () => {
        const group = await createGroup({}, [2, 3])
        const response = await request(app).delete(`/groups/${group.id}`).set('Authorization', `Bearer ${adminToken}`)

        expect(response.status).toBe(200)
        expect(response.body.message).toBe(`Success delete group with id ${group.id}`)
        expect(await Membership.count({ where: { groupId: group.id } })).toBe(0)
    })

    test.each([
        ['group already running', '/groups/1', adminToken, 400],
        ['not the admin', '/groups/3', memberToken, 403],
        ['group does not exist', '/groups/999', adminToken, 404]
    ])('%s → error', async (label, url, token, status) => {
        const response = await request(app).delete(url).set('Authorization', `Bearer ${token}`)

        expect(response.status).toBe(status)
    })
})
