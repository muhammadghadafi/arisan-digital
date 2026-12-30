process.env.NODE_ENV = 'test'

// Email tidak benar-benar dikirim
jest.mock('../utils/resend', () => ({ batch: { send: jest.fn() } }))

const fs = require('fs')
const path = require('path')
const { Sequelize } = require('sequelize')
const { sequelize, Payment } = require('../models')
const resend = require('../utils/resend')
const cron = require('node-cron')
const { sendReminder, startReminder } = require('../services/reminderService')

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

beforeEach(() => {
    jest.spyOn(console, 'log').mockImplementation(() => {})
    resend.batch.send.mockReset().mockImplementation(async (emails) => ({ data: { data: emails.map(() => ({ id: 'email-id' })) }, error: null }))
})

afterEach(() => {
    jest.restoreAllMocks()
})

afterAll(async () => {
    await sequelize.close()
})

// Putaran 6 (Arisan Kantor Lantai 3) jatuh tempo 2027-01-04. User 2 verified, user 3 rejected, user 6 dan 7 belum bayar
describe('sendReminder', () => {
    test('H-1 at 08.00 WIB → only members who have not paid', async () => {
        jest.spyOn(Date, 'now').mockReturnValue(new Date('2027-01-03T08:00:00+07:00').getTime())

        const sentCount = await sendReminder()
        const [emails] = resend.batch.send.mock.calls[0]

        expect(sentCount).toBe(3)
        expect(resend.batch.send).toHaveBeenCalledTimes(1)
        expect(emails.map((el) => el.to).sort()).toEqual(['hendra@demo.com', 'maya@demo.com', 'siti@demo.com'])
        expect(emails[0].subject).toBe('Pengingat arisan: Arisan Kantor Lantai 3 putaran 1')
        expect(emails[0].text).toContain('Senin, 4 Januari 2027')
        expect(emails[0].text).toContain('Rp50.000')
    })

    test.each([
        ['00.30 WIB on H-1 (still the day before in UTC)', '2027-01-03T00:30:00+07:00', 1],
        ['23.30 WIB on H-2', '2027-01-02T23:30:00+07:00', 0],
        ['on the due date', '2027-01-04T08:00:00+07:00', 0]
    ])('%s', async (label, now, calls) => {
        jest.spyOn(Date, 'now').mockReturnValue(new Date(now).getTime())

        await sendReminder()

        expect(resend.batch.send).toHaveBeenCalledTimes(calls)
    })

    test('waiting for verification counts as paid', async () => {
        // Putaran 3 jatuh tempo 2027-01-10: 4 verified, 1 pending
        jest.spyOn(Date, 'now').mockReturnValue(new Date('2027-01-09T08:00:00+07:00').getTime())

        expect(await sendReminder()).toBe(0)
        expect(resend.batch.send).not.toHaveBeenCalled()

        await Payment.update({ status: 'rejected' }, { where: { id: 15 } })

        expect(await sendReminder()).toBe(1)
    })

    test('Resend returns an error → does not crash', async () => {
        jest.spyOn(Date, 'now').mockReturnValue(new Date('2027-01-03T08:00:00+07:00').getTime())
        resend.batch.send.mockResolvedValue({ data: null, error: { message: 'API key is invalid' } })

        expect(await sendReminder()).toBe(0)
        expect(console.log).toHaveBeenCalledWith('Reminder gagal dikirim:', 'API key is invalid')
    })
})

describe('startReminder', () => {
    test('scheduled every day at 08.00 WIB, a failure does not crash the server', async () => {
        const schedule = jest.spyOn(cron, 'schedule').mockImplementation(() => {})
        startReminder()

        const [expression, runReminder, options] = schedule.mock.calls[0]
        expect(expression).toBe('0 8 * * *')
        expect(options).toEqual({ timezone: 'Asia/Jakarta' })

        jest.spyOn(Date, 'now').mockReturnValue(new Date('2027-01-03T08:00:00+07:00').getTime())
        resend.batch.send.mockRejectedValue(new Error('network down'))
        await runReminder()

        expect(console.log).toHaveBeenCalledWith('Reminder gagal:', 'network down')
    })
})

describe('without RESEND_API_KEY', () => {
    test('reminder is skipped', async () => {
        jest.resetModules()
        jest.doMock('../utils/resend', () => null)
        const reminderService = require('../services/reminderService')

        expect(await reminderService.sendReminder()).toBe(0)
    })
})
