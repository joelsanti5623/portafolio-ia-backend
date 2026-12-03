export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', 'https://joelsanti5623.github.io');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Método no permitido' });

    const { mensaje } = req.body || {};
    if (!mensaje || typeof mensaje !== 'string' || mensaje.length > 300) {
        return res.status(400).json({ error: 'Mensaje inválido' });
    }

    try {
        const r = await fetch(
            'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': process.env.GEMINI_API_KEY
                },
                body: JSON.stringify({
                    systemInstruction: {
                        parts: [{ text: 'Eres el asistente del portafolio de Joel Santiago Carreño Vargas, estudiante de desarrollo web en Campuslands (San Gil, Santander). Sabe HTML, CSS, JavaScript, Python y MySQL. Responde corto, en español y con tono amable. Si te preguntan algo que no tiene que ver con Joel o su portafolio, di que solo puedes hablar de eso.' }]
                    },
                    contents: [{ role: 'user', parts: [{ text: mensaje }] }],
                    generationConfig: { maxOutputTokens: 300 }
                })
            }
        );

       const data = await r.json();

if (!r.ok) {
    console.error('Error Gemini:', JSON.stringify(data));
    return res.status(200).json({ respuesta: 'Error de Gemini: ' + (data.error?.message || r.status) });
}

const texto = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No pude responder, intenta de nuevo.';
        res.status(200).json({ respuesta: texto });
    } catch (err) {
        res.status(500).json({ error: 'Error del servidor' });
    }
}
