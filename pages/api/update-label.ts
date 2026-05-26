import type { NextApiRequest, NextApiResponse } from 'next'
import crypto from 'crypto'

function safeCompare(a: string, b: string): boolean {
    try {
        return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
    } catch {
        return false
    }
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end()

    const incomingSecret = (req.headers['x-dashboard-secret'] as string) || ''
    if (!safeCompare(incomingSecret, process.env.CHATWOOT_SHARED_SECRET || '')) {
        return res.status(401).json({ error: 'Unauthorized' })
    }

    const { conversationId, newLabels } = req.body
    if (!conversationId || !Array.isArray(newLabels)) {
        return res.status(400).json({ error: 'Invalid body' })
    }

    const url = `${process.env.CHATWOOT_BASE_URL}/api/v1/accounts/${process.env.CHATWOOT_ACCOUNT_ID}/conversations/${conversationId}/labels`

    try {
        const chatwootRes = await fetch(url, {
            method: 'POST',
            headers: {
                'api_access_token': process.env.CHATWOOT_API_TOKEN || '',
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ labels: newLabels }),
        })

        if (!chatwootRes.ok) {
            const text = await chatwootRes.text()
            return res.status(502).json({ error: `Chatwoot ${chatwootRes.status}: ${text}` })
        }

        const data = await chatwootRes.json()
        return res.status(200).json({ data })
    } catch (e) {
        return res.status(500).json({ error: 'Internal error' })
    }
}
