const cron = require('node-cron')
const resend = require('../utils/resend')
const { Group, Payment, Round, User } = require('../models')

// Mengirim email ke anggota yang belum bayar untuk putaran yang jatuh tempo besok
// Mengembalikan jumlah email yang dikirim
const sendReminder = async () => {
    if (!resend) {
        console.log('Reminder dilewati, RESEND_API_KEY belum diisi')
        return 0
    }

    // Tanggal besok menurut WIB (UTC+7)
    const tomorrow = new Date(Date.now() + (24 + 7) * 60 * 60 * 1000).toISOString().slice(0, 10)
    const dueDate = new Date(tomorrow).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

    const rounds = await Round.findAll({
        where: { dueDate: tomorrow, winnerId: null },
        include: [
            {
                model: Group,
                as: 'group',
                include: { model: User, as: 'members', attributes: ['id', 'name', 'email'] }
            },
            { model: Payment, as: 'payments' }
        ]
    })

    const emails = []

    rounds.forEach((round) => {
        const { group, payments, roundNumber } = round
        // Bukti yang ditolak dianggap belum bayar
        const paidUserIds = payments.filter((el) => el.status !== 'rejected').map((el) => el.userId)
        const unpaidMembers = group.members.filter((el) => !paidUserIds.includes(el.id))

        unpaidMembers.forEach((member) => {
            emails.push({
                from: process.env.EMAIL_FROM,
                to: member.email,
                subject: `Pengingat arisan: ${group.name} putaran ${roundNumber}`,
                text: `Halo ${member.name},

Pembayaran "${group.name}" putaran ${roundNumber} jatuh tempo besok, ${dueDate}.
Nominal: Rp${group.amount.toLocaleString('id-ID')}

Silakan transfer, lalu upload bukti bayarnya di aplikasi Arisan Digital.
${process.env.CLIENT_URL || ''}`
            })
        })
    })

    let sentCount = 0

    // Resend menerima maksimal 100 email per request
    for (let i = 0; i < emails.length; i += 100) {
        const { data, error } = await resend.batch.send(emails.slice(i, i + 100), {
            // Satu alamat yang salah tidak menggagalkan email lainnya
            batchValidation: 'permissive',
            // Mencegah email dobel kalau reminder hari yang sama terkirim dua kali
            idempotencyKey: `reminder-${tomorrow}-${i}`
        })

        if (error) {
            console.log('Reminder gagal dikirim:', error.message)
        } else {
            sentCount += data.data.length
        }
    }

    return sentCount
}

// Jalan otomatis setiap hari jam 08.00 WIB
const startReminder = () => {
    cron.schedule('0 8 * * *', async () => {
        try {
            const sentCount = await sendReminder()
            console.log(`Reminder terkirim: ${sentCount} email`)
        } catch (err) {
            console.log('Reminder gagal:', err.message)
        }
    }, { timezone: 'Asia/Jakarta' })
}

module.exports = { sendReminder, startReminder }
