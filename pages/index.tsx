import type { NextPage } from 'next'
import KanbanBoard from '../components/KanbanBoard'
import useChatwoot from '../hooks/useChatwoot'

const Home: NextPage = () => {
    const [loaded, payload] = useChatwoot()

    const accountId = payload.data?.conversation?.accountID
        ? String(payload.data.conversation.accountID)
        : undefined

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
