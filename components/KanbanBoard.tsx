import React, { useState } from 'react'
import {
    DndContext,
    DragOverlay,
    PointerSensor,
    useSensor,
    useSensors,
    pointerWithin,
    DragStartEvent,
    DragEndEvent,
    DragOverEvent,
} from '@dnd-kit/core'
import { useDraggable, useDroppable } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useKanbanData, KanbanColumn, KanbanConversation } from '../hooks/useKanbanData'

interface DragData {
    conv: KanbanConversation
    columnLabel: string
}

function formatDate(ts: number): string {
    const d = new Date(ts * 1000)
    return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}`
}

function getChannelBadge(channel?: string): { bg: string; text: string } {
    const c = (channel || '').toLowerCase()
    if (c.includes('whatsapp'))  return { bg: '#25d366', text: 'W' }
    if (c.includes('instagram')) return { bg: '#e1306c', text: 'I' }
    if (c.includes('facebook'))  return { bg: '#1877f2', text: 'F' }
    if (c.includes('telegram'))  return { bg: '#0088cc', text: 'T' }
    if (c.includes('email'))     return { bg: '#6b7280', text: 'E' }
    if (c.includes('google'))    return { bg: '#4285f4', text: 'G' }
    return { bg: '#9ca3af', text: '·' }
}

function getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()
}

function ConversationCard({ conv, columnLabelSet, overlay = false }: {
    conv: KanbanConversation
    columnLabelSet: Set<string>
    overlay?: boolean
}) {
    const sender = conv.meta?.sender || {}
    const badge = getChannelBadge(conv.meta?.channel)
    const tags = (conv.labels || []).filter(l => !columnLabelSet.has(l))
    const service = conv.custom_attributes?.servico as string | undefined

    return (
        <div className={`card${overlay ? ' card--overlay' : ''}`}>
            <div className="card-top">
                <div className="card-avatar-wrap">
                    {sender.thumbnail ? (
                        <img className="card-avatar-img" src={sender.thumbnail} alt={sender.name || ''} />
                    ) : (
                        <div className="card-avatar-initials">
                            {sender.name ? getInitials(sender.name) : '?'}
                        </div>
                    )}
                    <div className="card-channel-badge" style={{ background: badge.bg }}>
                        <span className="card-channel-text">{badge.text}</span>
                    </div>
                </div>

                <div className="card-info">
                    <div className="card-name-row">
                        <span className="card-name">{sender.name || 'Sem nome'}</span>
                        <span className="card-date">{formatDate(conv.created_at)}</span>
                    </div>
                    {service && <div className="card-service">{service}</div>}
                    {tags.length > 0 && (
                        <div className="card-tags">
                            {tags.map(tag => (
                                <span key={tag} className="card-tag">{tag}</span>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <div className="card-footer">
                <span className="card-status">
                    <span className="card-status-dot" />
                    Hoje
                </span>
            </div>
        </div>
    )
}

function DraggableCard({ conv, columnLabel, columnLabelSet }: {
    conv: KanbanConversation
    columnLabel: string
    columnLabelSet: Set<string>
}) {
    const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
        id: conv.id,
        data: { conv, columnLabel } as DragData,
    })

    return (
        <div
            ref={setNodeRef}
            style={{
                transform: CSS.Translate.toString(transform),
                opacity: isDragging ? 0.35 : 1,
                cursor: isDragging ? 'grabbing' : 'grab',
            }}
            {...listeners}
            {...attributes}
        >
            <ConversationCard conv={conv} columnLabelSet={columnLabelSet} />
        </div>
    )
}

function DroppableColumn({ data, isOver, columnLabelSet }: {
    data: KanbanColumn
    isOver: boolean
    columnLabelSet: Set<string>
}) {
    const { setNodeRef } = useDroppable({ id: data.label })

    return (
        <div className="column">
            <div className="col-header" style={{ borderBottomColor: data.color }}>
                <span className="col-title-text">{data.title}</span>
            </div>
            <div ref={setNodeRef} className={`col-cards${isOver ? ' col-cards--over' : ''}`}>
                {data.conversations.length === 0 && (
                    <div className="col-empty">vazio</div>
                )}
                {data.conversations.slice(0, 20).map((conv) => (
                    <DraggableCard
                        key={conv.id}
                        conv={conv}
                        columnLabel={data.label}
                        columnLabelSet={columnLabelSet}
                    />
                ))}
            </div>
        </div>
    )
}

function SetupOverlay({ accountId, onSuccess }: { accountId: string; onSuccess: () => void }) {
    const [apiToken, setApiToken] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()
        setSubmitting(true)
        setError(null)
        try {
            const res = await fetch('/api/auth/setup', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-account-id': accountId,
                },
                body: JSON.stringify({ accountId, apiToken }),
            })
            if (!res.ok) {
                const json = await res.json()
                setError(json.error || 'Failed to save token')
                return
            }
            onSuccess()
        } catch {
            setError('Network error')
        } finally {
            setSubmitting(false)
        }
    }

    return (
        <div className="kanban-root" style={{ alignItems: 'center', justifyContent: 'center' }}>
            <form onSubmit={handleSubmit} style={{ maxWidth: 420, width: '100%', padding: '2rem', background: '#1e1e2e', borderRadius: 12, boxShadow: '0 4px 24px rgba(0,0,0,0.4)' }}>
                <h2 style={{ marginBottom: '0.5rem', fontSize: '1.2rem', fontWeight: 700 }}>Configurar Kanban</h2>
                <p style={{ marginBottom: '1.5rem', color: '#9ca3af', fontSize: '0.875rem' }}>
                    Cole o seu Access Token do Chatwoot para conectar este painel à sua conta.
                    <br /><br />
                    Encontre em: <strong>Chatwoot → Configurações de Perfil → Token de Acesso</strong>
                </p>
                <input
                    type="text"
                    value={apiToken}
                    onChange={e => setApiToken(e.target.value)}
                    placeholder="Cole o token aqui..."
                    required
                    style={{ width: '100%', padding: '0.6rem 0.8rem', borderRadius: 6, border: '1px solid #374151', background: '#111827', color: '#f9fafb', marginBottom: '1rem', boxSizing: 'border-box' }}
                />
                {error && <div style={{ color: '#f87171', marginBottom: '0.75rem', fontSize: '0.875rem' }}>{error}</div>}
                <button
                    type="submit"
                    disabled={submitting || !apiToken.trim()}
                    style={{ width: '100%', padding: '0.6rem', borderRadius: 6, background: '#3b82f6', color: '#fff', fontWeight: 600, border: 'none', cursor: submitting ? 'wait' : 'pointer', opacity: submitting ? 0.7 : 1 }}
                >
                    {submitting ? 'Validando...' : 'Conectar'}
                </button>
            </form>
        </div>
    )
}

export default function KanbanBoard({ accountId }: { accountId: string }) {
    const { columns, loading, error, notConfigured, refresh, moveConversation } = useKanbanData(accountId)
    const [activeData, setActiveData] = useState<DragData | null>(null)
    const [overColumnId, setOverColumnId] = useState<string | null>(null)

    const columnLabelSet = new Set(columns.map(c => c.label))

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    )

    const totalLeads = columns.reduce((sum, col) => sum + col.conversations.length, 0)

    if (notConfigured) {
        return <SetupOverlay accountId={accountId} onSuccess={refresh} />
    }

    function handleDragStart(event: DragStartEvent) {
        setActiveData(event.active.data.current as DragData)
    }

    function handleDragOver(event: DragOverEvent) {
        setOverColumnId(event.over ? String(event.over.id) : null)
    }

    async function handleDragEnd(event: DragEndEvent) {
        const dragData = activeData
        setActiveData(null)
        setOverColumnId(null)

        if (!dragData || !event.over) return

        const { conv, columnLabel: fromLabel } = dragData
        const toLabel = String(event.over.id)
        if (fromLabel === toLabel) return

        moveConversation(conv.id, fromLabel, toLabel, conv)

        const newLabels = (conv.labels || []).filter(l => l !== fromLabel).concat(toLabel)
        try {
            const res = await fetch('/api/update-label', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-account-id': accountId,
                },
                body: JSON.stringify({ conversationId: conv.id, newLabels }),
            })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
        } catch {
            refresh()
        }
    }

    return (
        <div className="kanban-root">
            <div className="kanban-topbar">
                <span className="kanban-title">Funil de Vendas</span>
                <span className="kanban-leads-count">{totalLeads} leads</span>
                <button onClick={refresh} disabled={loading} className="kanban-refresh">
                    {loading ? '...' : '↺ Atualizar'}
                </button>
            </div>

            {error && <div className="kanban-error">Erro ao carregar: {error}</div>}

            <DndContext
                sensors={sensors}
                collisionDetection={pointerWithin}
                onDragStart={handleDragStart}
                onDragOver={handleDragOver}
                onDragEnd={handleDragEnd}
            >
                <div className="kanban-board">
                    {loading && columns.length === 0
                        ? <div className="kanban-loading">Carregando conversas...</div>
                        : columns.map((col) => (
                            <DroppableColumn
                                key={col.label}
                                data={col}
                                isOver={overColumnId === col.label && activeData?.columnLabel !== col.label}
                                columnLabelSet={columnLabelSet}
                            />
                        ))
                    }
                </div>

                <DragOverlay dropAnimation={null}>
                    {activeData ? (
                        <ConversationCard
                            conv={activeData.conv}
                            columnLabelSet={columnLabelSet}
                            overlay
                        />
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    )
}
