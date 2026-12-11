// Orígenes que pueden llamar a este backend (GitHub Pages y Live Server local)
const ORIGENES_PERMITIDOS = [
    'https://joelsanti5623.github.io',
    'http://127.0.0.1:5500',
    'http://localhost:5500'
];

// Modelos en orden de prioridad: si el primero falla, prueba el siguiente
const MODELOS = [
    'gemini-3.8-flash',
    'gemini-3.7-flash',
    'gemini-3.6-flash'
];

const SYSTEM_PROMPT = 'Eres el asistente del portafolio de Joel Santiago Carreño Vargas, estudiante de desarrollo web en Campuslands (San Gil, Santander). Sabe HTML, CSS, JavaScript, Python y MySQL. Responde corto, en español y con tono amable. Si te preguntan algo que no tiene que ver con Joel o su portafolio, di que solo puedes hablar de eso.';

async function preguntarAGemini(modelo, mensaje) {
    const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': process.env.GEMINI_API_KEY
            },
            body: JSON.stringify({
                systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
                contents: [{ role: 'user', parts: [{ text: mensaje }] }],
                generationConfig: { maxOutputTokens: 300 }
            })
        }
    );
    const data = await r.json();
    return { ok: r.ok, status: r.status, data };
}

export default async function handler(req, res) {
    // CORS: solo permitimos los orígenes de la lista
    const origin = req.headers.origin;
    if (ORIGENES_PERMITIDOS.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
    }
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Respuesta al preflight del navegador
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

    const { mensaje } = req.body || {};
    if (!mensaje || typeof mensaje !== 'string' || mensaje.length > 300) {
        return res.status(400).json({ error: 'Mensaje inválido' });
    }

    if (!process.env.GEMINI_API_KEY) {
        console.error('Falta la variable GEMINI_API_KEY en Vercel');
        return res.status(500).json({ error: 'Configuración incompleta en el servidor' });
    }

    let ultimoError = '';

    for (const modelo of MODELOS) {
        try {
            const { ok, status, data } = await preguntarAGemini(modelo, mensaje);

            if (ok) {
                const texto = data.candidates?.[0]?.content?.parts?.[0]?.text;
                if (texto) return res.status(200).json({ respuesta: texto });
                ultimoError = `${modelo}: respuesta vacía`;
                continue;
            }

            ultimoError = `${modelo} (${status}): ${data.error?.message || 'error desconocido'}`;
            console.error('Fallo con', ultimoError);
        } catch (err) {
            ultimoError = `${modelo}: ${err.message}`;
            console.error('Fallo con', ultimoError);
        }
    }

    console.error('Todos los modelos fallaron. Último error:', ultimoError);
    return res.status(200).json({
        respuesta: '🤖 La IA está muy ocupada en este momento. Intenta de nuevo en un minuto.'
    });
}
