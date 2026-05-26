import { useState, useEffect, useCallback } from 'react'

export interface KanbanConversation {
  id: number
  created_at: number
  labels?: string[]
  custom_attributes?: Record<string, unknown>
  meta?: {
    sender?: {
      name?: string
      phone_number?: string
      email?: string
      thumbnail?: string
    }
    assignee?: { name?: string; thumbnail?: string }
    channel?: string
  }
}

export interface KanbanColumn {
  label: string
  title: string
  color: string
  conversations: KanbanConversation[]
}

export function useKanbanData(accountId: string | undefined) {
    const [columns, setColumns] = useState<KanbanColumn[]>([])
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [notConfigured, setNotConfigured] = useState(false)
    const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

    const fetchData = useCallback(async () => {
        if (!accountId) return
        setLoading(true)
        setError(null)
        try {
            const res = await window.fetch('/api/conversations', {
                headers: { 'x-account-id': accountId },
            })
            if (res.status === 404) {
                const json = await res.json()
                if (json.error === 'not_configured') {
                    setNotConfigured(true)
                    return
                }
            }
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const json = await res.json()
            setColumns(json.columns)
            setNotConfigured(false)
            setLastUpdated(new Date())
        } catch (e) {
            setError(e instanceof Error ? e.message : 'Unknown error')
        } finally {
            setLoading(false)
        }
    }, [accountId])

    useEffect(() => {
        fetchData()
        const interval = setInterval(fetchData, 30000)
        return () => clearInterval(interval)
    }, [fetchData])

    const moveConversation = useCallback((
        convId: number,
        fromLabel: string,
        toLabel: string,
        convSnapshot: KanbanConversation,
    ) => {
        const updatedConv: KanbanConversation = {
            ...convSnapshot,
            labels: (convSnapshot.labels || []).filter(l => l !== fromLabel).concat(toLabel),
        }
        setColumns(prev => prev.map(col => {
            if (col.label === fromLabel) {
                return { ...col, conversations: col.conversations.filter(c => c.id !== convId) }
            }
            if (col.label === toLabel) {
                return { ...col, conversations: [updatedConv, ...col.conversations] }
            }
            return col
        }))
    }, [])

    return { columns, loading, error, notConfigured, lastUpdated, refresh: fetchData, moveConversation }
}
