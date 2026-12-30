const { GoogleGenAI } = require('@google/genai')

// Dibuat hanya kalau key Gemini sudah diisi di .env
let ai = null

if (process.env.GEMINI_API_KEY) {
    ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY })
}

module.exports = ai
