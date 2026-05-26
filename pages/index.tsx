import type { NextPage } from 'next'
import KanbanBoard from '../components/KanbanBoard'
import useChatwoot from '../hooks/useChatwoot'

const Home: NextPage = () => {
    const [loaded, payload] = useChatwoot()

    // humps camelizes account_id → accountId (lowercase d)
    // fall back to accountID in case Chatwoot sends it pre-camelized
    const conv = (payload as unknown as Record<string, unknown>)?.conversation as Record<string, unknown> | undefined
    const rawId = conv?.accountId ?? conv?.accountID ?? conv?.account_id
    const accountId = rawId ? String(rawId) : undefined

    console.log("[index] loaded:", loaded, "| accountId resolved:", !!accountId, "| conv present:", !!conv)

    if (!loaded || !accountId) {
        return (
            <div style={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center', color: '#9ca3af' }}>
                Carregando...
            </div>
        )
    }

    return <KanbanBoard accountId={accountId} />
}

export default Home
