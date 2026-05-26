import type { NextApiRequest, NextApiResponse } from 'next'
import { getTenant } from '../../lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end()

    const accountId = req.headers['x-account-id'] as string
    if (!accountId) return res.status(400).json({ error: 'Missing account id' })

    const tenant = getTenant(accountId)
    if (!tenant) return res.status(401).json({ error: 'Not configured' })

    const { conversationId, newLabels } = req.body
    if (!conversationId || !Array.isArray(newLabels)) {
        return res.status(400).json({ error: 'Invalid body' })
    }

    const url = `${process.env.CHATWOOT_BASE_URL}/api/v1/accounts/${accountId}/conversations/${conversationId}/labels`

    try {
        const chatwootRes = await fetch(url, {
            method: 'POST',
            headers: {
                api_access_token: tenant.api_token,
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
    } catch {
        return res.status(500).json({ error: 'Internal error' })
    }
}
