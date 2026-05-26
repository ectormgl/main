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

const LABEL_CONFIG: Record<string, { color: string; label: string }> = {
    'novo-contato':       { color: '#1a1a1a', label: 'Novo Contato' },
    'qualificado':        { color: '#22c55e', label: 'Qualificado' },
    'agendado':           { color: '#3b82f6', label: 'Agendado' },
    'atendimento-humano': { color: '#f59e0b', label: 'Atendimento Humano' },
    'pagamento-pendente': { color: '#f97316', label: 'Pagamento Pendente' },
    'cliente':            { color: '#8b5cf6', label: 'Cliente' },
    'testador':           { color: '#06b6d4', label: 'Testador' },
}

const COLUMN_LABEL_KEYS = new Set(Object.keys(LABEL_CONFIG))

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

function ConversationCard({ conv, columnLabel, overlay = false }: {
    conv: KanbanConversation
    columnLabel: string
    overlay?: boolean
}) {
    const sender = conv.meta?.sender || {}
    const badge = getChannelBadge(conv.meta?.channel)
    const tags = (conv.labels || []).filter(l => !COLUMN_LABEL_KEYS.has(l))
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

function DraggableCard({ conv, columnLabel }: { conv: KanbanConversation; columnLabel: string }) {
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
            <ConversationCard conv={conv} columnLabel={columnLabel} />
        </div>
    )
}

function DroppableColumn({ data, isOver }: { data: KanbanColumn; isOver: boolean }) {
    const cfg = LABEL_CONFIG[data.label] || { color: '#888', label: data.label }
    const { setNodeRef } = useDroppable({ id: data.label })

    return (
        <div className="column">
            <div className="col-header" style={{ borderBottomColor: cfg.color }}>
                <span className="col-title-text">{cfg.label}</span>
            </div>
            <div ref={setNodeRef} className={`col-cards${isOver ? ' col-cards--over' : ''}`}>
                {data.conversations.length === 0 && (
                    <div className="col-empty">vazio</div>
                )}
                {data.conversations.slice(0, 20).map((conv) => (
                    <DraggableCard key={conv.id} conv={conv} columnLabel={data.label} />
                ))}
            </div>
        </div>
    )
}

export default function KanbanBoard() {
    const secret = process.env.NEXT_PUBLIC_DASHBOARD_SECRET
    const { columns, loading, error, refresh, moveConversation } = useKanbanData(secret)
    const [activeData, setActiveData] = useState<DragData | null>(null)
    const [overColumnId, setOverColumnId] = useState<string | null>(null)

    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    )

    const totalLeads = columns.reduce((sum, col) => sum + col.conversations.length, 0)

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

        // Optimistic move
        moveConversation(conv.id, fromLabel, toLabel, conv)

        // Persist to Chatwoot
        const newLabels = (conv.labels || []).filter(l => l !== fromLabel).concat(toLabel)
        try {
            const res = await fetch('/api/update-label', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-dashboard-secret': secret || '',
                },
                body: JSON.stringify({ conversationId: conv.id, newLabels }),
            })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
        } catch {
            // Revert on failure by re-fetching server state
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
                            />
                        ))
                    }
                </div>

                <DragOverlay dropAnimation={null}>
                    {activeData ? (
                        <ConversationCard
                            conv={activeData.conv}
                            columnLabel={activeData.columnLabel}
                            overlay
                        />
                    ) : null}
                </DragOverlay>
            </DndContext>
        </div>
    )
}
