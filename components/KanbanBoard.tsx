import React from 'react'
import { useKanbanData, KanbanColumn, KanbanConversation } from '../hooks/useKanbanData'

const LABEL_CONFIG: Record<string, { color: string; label: string }> = {
  'novo-contato':       { color: '#1a1a1a', label: 'Novo contato' },
  'qualificado':        { color: '#22c55e', label: 'Qualificado' },
  'agendado':           { color: '#3b82f6', label: 'Agendado' },
  'atendimento-humano': { color: '#f59e0b', label: 'Atendimento humano' },
  'pagamento-pendente': { color: '#f97316', label: 'Pagamento pendente' },
  'cliente':            { color: '#8b5cf6', label: 'Cliente' },
  'testador':           { color: '#06b6d4', label: 'Testador' },
}

function timeAgo(ts: number): string {
  const d = Math.floor((Date.now() - ts * 1000) / 60000)
  if (d < 1) return 'agora'
  if (d < 60) return `${d}m`
  if (d < 1440) return `${Math.floor(d / 60)}h`
  return `${Math.floor(d / 1440)}d`
}

function ConversationCard({ conv }: { conv: KanbanConversation }) {
  const contact = conv.meta?.sender || {}
  const agent = conv.meta?.assignee
  return (
    <div className="card">
      <p className="card-name">{contact.name || 'Sem nome'}</p>
      <p className="card-sub">{contact.phone_number || contact.email || ''}</p>
      <div className="card-footer">
        <span className="card-time">{timeAgo(conv.created_at)}</span>
        {agent?.name && (
          <div className="card-avatar" title={agent.name}>
            {agent.name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase()}
          </div>
        )}
      </div>
    </div>
  )
}

function Column({ data }: { data: KanbanColumn }) {
  const cfg = LABEL_CONFIG[data.label] || { color: '#888', label: data.label }
  return (
    <div className="column">
      <div className="col-header">
        <div className="col-title">
          <span className="col-dot" style={{ background: cfg.color }} />
          <span>{cfg.label}</span>
        </div>
        <span className="col-count">{data.conversations.length}</span>
      </div>
      <div className="col-cards">
        {data.conversations.length === 0 && (
          <div className="col-empty">vazio</div>
        )}
        {data.conversations.slice(0, 20).map((conv) => (
          <ConversationCard key={conv.id} conv={conv} />
        ))}
      </div>
    </div>
  )
}

export default function KanbanBoard() {
  const secret = process.env.NEXT_PUBLIC_DASHBOARD_SECRET
  const { columns, loading, error, lastUpdated, refresh } = useKanbanData(secret)

  return (
    <div className="kanban-root">
      <div className="kanban-topbar">
        <span className="kanban-title">Funil de Leads</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {lastUpdated && (
            <span className="kanban-updated">
              atualizado {lastUpdated.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}
          <button onClick={refresh} disabled={loading} className="kanban-refresh">
            {loading ? '...' : '↺ Atualizar'}
          </button>
        </div>
      </div>

      {error && <div className="kanban-error">Erro ao carregar: {error}</div>}

      <div className="kanban-board">
        {loading && columns.length === 0
          ? <div className="kanban-loading">Carregando conversas...</div>
          : columns.map((col) => <Column key={col.label} data={col} />)
        }
      </div>
    </div>
  )
}
