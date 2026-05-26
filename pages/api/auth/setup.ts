import type { NextApiRequest, NextApiResponse } from 'next'
import { upsertTenant } from '../../../lib/db'

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'POST') return res.status(405).end()

    const { accountId, apiToken } = req.body
    const headerAccountId = req.headers['x-account-id'] as string

    if (!accountId || !apiToken || accountId !== headerAccountId) {
        return res.status(400).json({ error: 'Invalid request' })
    }

    const validateRes = await fetch(
        `${process.env.CHATWOOT_BASE_URL}/api/v1/accounts/${accountId}/labels`,
        { headers: { api_access_token: apiToken } }
    )

    if (!validateRes.ok) {
        return res.status(401).json({ error: 'Invalid token or account' })
    }

    upsertTenant(accountId, apiToken)
    return res.status(200).json({ ok: true })
}
