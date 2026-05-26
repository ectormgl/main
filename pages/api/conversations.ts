import type { NextApiRequest, NextApiResponse } from 'next'
import { getTenant } from '../../lib/db'

async function fetchLabelConversations(
    base: string,
    accountId: string,
    apiToken: string,
    label: string,
): Promise<unknown[]> {
    const url = `${base}/api/v1/accounts/${accountId}/conversations?labels[]=${label}&page=1`
    const res = await fetch(url, { headers: { api_access_token: apiToken } })
    if (!res.ok) return []
    const data = await res.json()
    return data.data?.payload || []
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
    if (req.method !== 'GET') return res.status(405).end()

    const accountId = req.headers['x-account-id'] as string
    if (!accountId) return res.status(400).json({ error: 'Missing account id' })

    const tenant = getTenant(accountId)
    if (!tenant) return res.status(404).json({ error: 'not_configured' })

    const base = process.env.CHATWOOT_BASE_URL!

    try {
        const labelsRes = await fetch(`${base}/api/v1/accounts/${accountId}/labels`, {
            headers: { api_access_token: tenant.api_token },
        })
        if (!labelsRes.ok) return res.status(502).json({ error: 'Failed to fetch labels' })

        const labelsData = await labelsRes.json()
        const labels: Array<{ title: string; color: string }> = labelsData.payload || []

        const columns = await Promise.all(
            labels.map(async ({ title, color }) => ({
                label: title,
                title,
                color,
                conversations: await fetchLabelConversations(base, accountId, tenant.api_token, title),
            }))
        )

        res.setHeader('Cache-Control', 'no-store')
        return res.status(200).json({ columns })
    } catch {
        return res.status(500).json({ error: 'Internal error' })
    }
}
