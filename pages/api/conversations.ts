import type { NextApiRequest, NextApiResponse } from 'next'
import crypto from 'crypto'

const LABELS = [
  'novo-contato',
  'qualificado',
  'agendado',
  'atendimento-humano',
  'pagamento-pendente',
  'cliente',
  'testador',
]

function safeCompare(a: string, b: string): boolean {
  try {
    return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
  } catch {
    return false
  }
}

async function fetchLabel(label: string): Promise<unknown[]> {
  const url = `${process.env.CHATWOOT_BASE_URL}/api/v1/accounts/${process.env.CHATWOOT_ACCOUNT_ID}/conversations?labels[]=${label}&page=1`
  const res = await fetch(url, {
    headers: { api_access_token: process.env.CHATWOOT_API_TOKEN || '' },
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.data?.payload || []
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') return res.status(405).end()

  const incomingSecret = (req.headers['x-dashboard-secret'] as string) || ''
  const expectedSecret = process.env.CHATWOOT_SHARED_SECRET || ''

  if (!safeCompare(incomingSecret, expectedSecret)) {
    return res.status(401).json({ error: 'Unauthorized' })
  }

  try {
    const results = await Promise.all(
      LABELS.map(async (label) => ({
        label,
        conversations: await fetchLabel(label),
      }))
    )

    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=60')
    return res.status(200).json({ data: results })
  } catch {
    return res.status(500).json({ error: 'Internal error' })
  }
}
