process.env.NODE_ENV = 'test'

// Cloudinary dan Gemini tidak benar-benar dipanggil
jest.mock('../utils/cloudinary', () => ({ uploader: { upload: jest.fn() } }))
jest.mock('../utils/gemini', () => ({ interactions: { create: jest.fn() } }))

const request = require('supertest')
const fs = require('fs')
const path = require('path')
const { Sequelize } = require('sequelize')
const app = require('../app')
const io = require('../utils/socket')
const cloudinary = require('../utils/cloudinary')
const ai = require('../utils/gemini')
const { sequelize, Payment } = require('../models')
const { signToken } = require('../helpers/jwt')

// Mengosongkan database test lalu isi ulang dari seeder
const seeders = fs.readdirSync(path.join(__dirname, '../seeders')).sort().map((el) => require(`../seeders/${el}`))

const image = Buffer.from('fake image')
const jpg = { filename: 'bukti.jpg', contentType: 'image/jpeg' }

// Grup 2 (Rp50.000): admin user 2, anggota 2, 3, 6, 7. Di putaran 6: user 2 verified, user 3 rejected
const adminToken = signToken({ id: 2 })
const rejectedToken = signToken({ id: 3 })
const unpaidToken = signToken({ id: 6 })
const outsiderToken = signToken({ id: 1 })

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
    jest.spyOn(console, 'log').mockImplementation(() => {})
    cloudinary.uploader.upload.mockReset().mockResolvedValue({ secure_url: 'https://res.cloudinary.com/arisan/bukti.jpg' })
    ai.interactions.create.mockReset().mockResolvedValue({ output_text: ' Nominal Rp50.000 sesuai. ' })
})

afterEach(() => {
    jest.restoreAllMocks()
})

afterAll(async () => {
    await sequelize.close()
})

describe('POST /rounds/:id/payments', () => {
    test('success, amount taken from the group and AI note saved', async () => {
        const response = await request(app)
            .post('/rounds/6/payments')
            .set('Authorization', `Bearer ${unpaidToken}`)
            .field('amount', '1')
            .field('status', 'verified')
            .field('userId', '7')
            .attach('image', image, jpg)

        expect(response.status).toBe(201)
        expect(response.body.payment).toEqual({
            id: expect.any(Number),
            roundId: 6,
            userId: 6,
            amount: 50000,
            status: 'pending',
            proofUrl: 'https://res.cloudinary.com/arisan/bukti.jpg',
            aiNote: 'Nominal Rp50.000 sesuai.'
        })
        expect(io.to).toHaveBeenCalledWith('group-2')
        expect(emit).toHaveBeenCalledWith('payment:updated', {
            groupId: 2,
            roundId: 6,
            paymentId: response.body.payment.id,
            userId: 6,
            status: 'pending'
        })

        // Yang dikirim ke AI: nominal grup + gambar
        const [params, options] = ai.interactions.create.mock.calls[0]
        expect(params.input[0].text).toContain('Rp50.000')
        expect(params.input[1]).toEqual({ type: 'image', data: image.toString('base64'), mime_type: 'image/jpeg' })
        expect(options).toEqual({ timeout_ms: 15000, retries: { strategy: 'none' } })
    })

    test.each([
        ['still pending', unpaidToken],
        ['already verified', adminToken]
    ])('%s → 400 and nothing is uploaded', async (label, token) => {
        const response = await request(app).post('/rounds/6/payments').set('Authorization', `Bearer ${token}`).attach('image', image, jpg)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('You already sent payment for this round')
        expect(cloudinary.uploader.upload).not.toHaveBeenCalled()
    })

    test('rejected proof can be uploaded again, still one payment per round', async () => {
        const response = await request(app).post('/rounds/6/payments').set('Authorization', `Bearer ${rejectedToken}`).attach('image', image, jpg)

        expect(response.status).toBe(201)
        expect(response.body.payment).toMatchObject({ id: 17, userId: 3, status: 'pending', proofUrl: 'https://res.cloudinary.com/arisan/bukti.jpg' })
        expect(await Payment.count({ where: { roundId: 6, userId: 3 } })).toBe(1)
    })

    test('admin verifies while a re-upload is in progress → payment stays verified', async () => {
        await Payment.update({ status: 'rejected' }, { where: { id: 17 } })
        cloudinary.uploader.upload.mockImplementation(async () => {
            await Payment.update({ status: 'verified' }, { where: { id: 17 } })
            return { secure_url: 'https://res.cloudinary.com/arisan/telat.jpg' }
        })

        const response = await request(app).post('/rounds/6/payments').set('Authorization', `Bearer ${rejectedToken}`).attach('image', image, jpg)

        expect(response.status).toBe(400)
        expect((await Payment.findByPk(17)).status).toBe('verified')
    })

    test('AI fails → payment is still saved without a note', async () => {
        ai.interactions.create.mockRejectedValue(new Error('quota exceeded'))
        const response = await request(app).post('/rounds/7/payments').set('Authorization', `Bearer ${unpaidToken}`).attach('image', image, jpg)

        expect(response.status).toBe(201)
        expect(response.body.payment.aiNote).toBeNull()
    })

    test('two uploads at the same time → only one payment', async () => {
        const responses = await Promise.all([1, 2].map(() => {
            return request(app).post('/rounds/8/payments').set('Authorization', `Bearer ${unpaidToken}`).attach('image', image, jpg)
        }))

        expect(responses.map((el) => el.status).sort()).toEqual([201, 400])
        expect(await Payment.count({ where: { roundId: 8, userId: 6 } })).toBe(1)
    })

    test('no file → 400', async () => {
        const response = await request(app).post('/rounds/9/payments').set('Authorization', `Bearer ${unpaidToken}`)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Please upload an image')
    })

    test('file is not an image → 400', async () => {
        const response = await request(app)
            .post('/rounds/9/payments')
            .set('Authorization', `Bearer ${unpaidToken}`)
            .attach('image', Buffer.from('<svg onload="alert(1)"/>'), { filename: 'x.svg', contentType: 'image/svg+xml' })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Only JPG, PNG, or WEBP images are allowed')
    })

    test('file is larger than 2 MB → 400', async () => {
        const response = await request(app)
            .post('/rounds/9/payments')
            .set('Authorization', `Bearer ${unpaidToken}`)
            .attach('image', Buffer.alloc(2 * 1024 * 1024 + 1), jpg)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Image size max 2 MB')
    })

    test('broken form-data → 400, not 500', async () => {
        const response = await request(app)
            .post('/rounds/9/payments')
            .set('Authorization', `Bearer ${unpaidToken}`)
            .set('Content-Type', 'multipart/form-data; boundary=xx')
            .send('--xx\r\nContent-Disposition: form-data; name="image"; filename="a.jpg"\r\nContent-Type: image/jpeg\r\n\r\nabc')

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Invalid upload')
    })

    test('Cloudinary says it is not an image → 400', async () => {
        cloudinary.uploader.upload.mockRejectedValue({ name: 'Error', message: 'Invalid image file', http_code: 400 })
        const response = await request(app).post('/rounds/9/payments').set('Authorization', `Bearer ${unpaidToken}`).attach('image', image, jpg)

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Image cannot be read, please upload another image')
    })

    test('Cloudinary is down → 500 without internal details, nothing saved', async () => {
        cloudinary.uploader.upload.mockRejectedValue({ name: 'Error', message: 'Unknown API key 12345', http_code: 401 })
        const response = await request(app).post('/rounds/9/payments').set('Authorization', `Bearer ${unpaidToken}`).attach('image', image, jpg)

        expect(response.status).toBe(500)
        expect(response.body).toEqual({ message: 'Internal Server Error' })
        expect(await Payment.count({ where: { roundId: 9 } })).toBe(0)
    })

    test('not a member → 403, round does not exist → 404', async () => {
        const outsider = await request(app).post('/rounds/6/payments').set('Authorization', `Bearer ${outsiderToken}`)
        const notFound = await request(app).post('/rounds/999/payments').set('Authorization', `Bearer ${unpaidToken}`)

        expect(outsider.status).toBe(403)
        expect(notFound.status).toBe(404)
        expect(cloudinary.uploader.upload).not.toHaveBeenCalled()
    })
})

describe('PATCH /payments/:id', () => {
    // Payment 15: grup 1 putaran 3, admin user 1, milik user 3
    test('admin verifies, then changes their mind before the draw', async () => {
        const verified = await request(app).patch('/payments/15').set('Authorization', `Bearer ${outsiderToken}`).send({ status: 'verified', amount: 1 })
        const rejected = await request(app).patch('/payments/15').set('Authorization', `Bearer ${outsiderToken}`).send({ status: 'rejected' })

        expect(verified.status).toBe(200)
        expect(verified.body.payment).toMatchObject({ id: 15, status: 'verified', amount: 100000 })
        expect(rejected.status).toBe(200)
        expect(rejected.body.payment.status).toBe('rejected')
        expect(emit).toHaveBeenCalledWith('payment:updated', { groupId: 1, roundId: 3, paymentId: 15, userId: 3, status: 'verified' })
    })

    test.each([['pending'], ['lunas'], [undefined], [['verified']]])('status %s → 400', async (status) => {
        const response = await request(app).patch('/payments/15').set('Authorization', `Bearer ${outsiderToken}`).send({ status })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Status must be verified or rejected')
    })

    test('round is already drawn → 400', async () => {
        const response = await request(app).patch('/payments/1').set('Authorization', `Bearer ${outsiderToken}`).send({ status: 'rejected' })

        expect(response.status).toBe(400)
        expect(response.body.message).toBe('Round is already drawn')
        expect((await Payment.findByPk(1)).status).toBe('verified')
    })

    test('owner of the payment cannot verify their own payment → 403', async () => {
        const response = await request(app).patch('/payments/15').set('Authorization', `Bearer ${rejectedToken}`).send({ status: 'verified' })

        expect(response.status).toBe(403)
    })

    test('payment does not exist → 404, id is text → 400', async () => {
        const notFound = await request(app).patch('/payments/999').set('Authorization', `Bearer ${adminToken}`).send({ status: 'verified' })
        const text = await request(app).patch('/payments/abc').set('Authorization', `Bearer ${adminToken}`).send({ status: 'verified' })

        expect(notFound.status).toBe(404)
        expect(text.status).toBe(400)
    })
})

describe('without GEMINI_API_KEY', () => {
    test('payment proof has no AI note', async () => {
        jest.resetModules()
        jest.doMock('../utils/gemini', () => null)
        const { checkPaymentProof } = require('../services/aiService')

        expect(await checkPaymentProof({ buffer: image, mimetype: 'image/jpeg' }, 50000)).toBeNull()
    })
})
