import { useState, useEffect, useCallback } from 'react'

export interface KanbanConversation {
  id: number
  created_at: number
  meta?: {
    sender?: { name?: string; phone_number?: string; email?: string }
    assignee?: { name?: string }
  }
}

export interface KanbanColumn {
  label: string
  conversations: KanbanConversation[]
}

export function useKanbanData(sharedSecret: string | undefined) {
  const [columns, setColumns] = useState<KanbanColumn[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const fetchData = useCallback(async () => {
    if (!sharedSecret) return
    setLoading(true)
    setError(null)
    try {
      const res = await window.fetch('/api/conversations', {
        headers: { 'x-dashboard-secret': sharedSecret },
      })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = await res.json()
      setColumns(json.data)
      setLastUpdated(new Date())
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Unknown error')
    } finally {
      setLoading(false)
    }
  }, [sharedSecret])

  useEffect(() => {
    fetchData()
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  return { columns, loading, error, lastUpdated, refresh: fetchData }
}
