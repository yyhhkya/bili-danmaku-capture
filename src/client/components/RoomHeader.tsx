import { ArrowsClockwise, CaretDown, CaretUp, Trash, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useState } from 'react'

import type { RoomSummary } from '../../shared/types.js'
import { connectionLabel, liveLabel } from '../lib/format.js'

interface Props {
  room: RoomSummary
  onReconnect: () => Promise<void>
  onRemove: () => Promise<void>
}

const TONE_CLASS: Record<string, string> = {
  live: 'border-live/25 bg-live/10 text-live',
  warn: 'border-warn/25 bg-warn/10 text-warn',
  danger: 'border-danger/25 bg-danger/10 text-danger',
  muted: 'border-line bg-ink-850 text-zinc-500',
}

const DOT_CLASS: Record<string, string> = {
  live: 'bg-live',
  warn: 'bg-warn',
  danger: 'bg-danger',
  muted: 'bg-zinc-600',
}

function Chip({ label, tone }: { label: string; tone: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] ${TONE_CLASS[tone] ?? TONE_CLASS.muted}`}
    >
      <span className={`size-1 rounded-full ${DOT_CLASS[tone] ?? DOT_CLASS.muted}`} />
      {label}
    </span>
  )
}

export function RoomHeader({ room, onReconnect, onRemove }: Props) {
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // 移动端默认只留一行房间条，点开才显示徽章、标题与操作
  const [open, setOpen] = useState(false)

  useEffect(() => {
    setConfirming(false)
    setError(null)
    setOpen(false)
  }, [room.roomId])

  const live = liveLabel(room.liveStatus)
  const connection = connectionLabel(room.connection)

  async function handleReconnect() {
    if (busy) return
    setBusy(true)
    setError(null)
    try {
      await onReconnect()
    } catch (err) {
      setError(err instanceof Error ? err.message : '重连失败')
    } finally {
      setBusy(false)
    }
  }

  async function handleRemove() {
    if (busy) return
    if (!confirming) {
      setConfirming(true)
      return
    }
    setBusy(true)
    setError(null)
    try {
      await onRemove()
    } catch (err) {
      setError(err instanceof Error ? err.message : '移除失败')
      setBusy(false)
    }
  }

  return (
    <section className="relative overflow-hidden border-b border-line">
      {room.cover ? (
        <img
          src={room.cover}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-[0.07] blur-2xl"
        />
      ) : null}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(10,12,15,0.35), rgba(10,12,15,0.92) 70%, #0a0c0f)',
        }}
      />

      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls="room-detail"
          className="flex w-full items-center gap-2 px-4 py-2.5 text-left sm:hidden"
        >
          <span className={`size-1.5 shrink-0 rounded-full ${DOT_CLASS[live.tone] ?? DOT_CLASS.muted}`} />
          <span
            className={`size-1.5 shrink-0 rounded-full ${DOT_CLASS[connection.tone] ?? DOT_CLASS.muted}`}
          />
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-zinc-200">
            {room.uname || '未知主播'}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-zinc-500">
            {open ? '收起' : '详情'}
            {open ? <CaretUp size={10} weight="bold" /> : <CaretDown size={10} weight="bold" />}
          </span>
        </button>

        <div
          id="room-detail"
          className={`${open ? 'block' : 'hidden'} px-4 pb-3 sm:block sm:px-6 sm:pb-4 sm:pt-4`}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
              <Chip label={live.label} tone={live.tone} />
              <Chip label={connection.label} tone={connection.tone} />
              <span className="min-w-0 truncate font-mono text-[10px] text-zinc-600">
                ID {room.roomId}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleReconnect()}
                disabled={busy}
                aria-label="重连"
                title="重连"
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-900/70 px-2 py-1.5 text-[11px] text-zinc-400 transition-colors hover:border-line-strong hover:text-zinc-100 active:scale-[0.98] disabled:opacity-50 sm:px-2.5"
              >
                <ArrowsClockwise
                  size={13}
                  weight="regular"
                  className={busy ? 'animate-spin' : undefined}
                />
                <span className="hidden sm:inline">重连</span>
              </button>
              <button
                type="button"
                onClick={() => void handleRemove()}
                disabled={busy}
                aria-label={confirming ? '确认移除' : '移除'}
                title={confirming ? '确认移除' : '移除'}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-[11px] transition-colors active:scale-[0.98] disabled:opacity-50 sm:px-2.5 ${
                  confirming
                    ? 'border-danger/40 bg-danger/10 text-danger'
                    : 'border-line bg-ink-900/70 text-zinc-500 hover:border-danger/30 hover:text-danger'
                }`}
              >
                <Trash size={13} weight="regular" />
                <span className={confirming ? 'inline' : 'hidden sm:inline'}>
                  {confirming ? '确认移除' : '移除'}
                </span>
              </button>
            </div>
          </div>

          <h2 className="mt-1.5 hidden max-w-3xl truncate text-base font-semibold tracking-tight text-zinc-100 sm:mt-2 sm:block sm:text-lg">
            {room.uname || '未知主播'}
          </h2>
          <p className="mt-0.5 truncate text-[11px] text-zinc-500 sm:mt-1 sm:text-xs">
            {room.title}
            {room.areaName ? ` · ${room.areaName}` : ''}
          </p>
        </div>

        {error || room.lastError ? (
          <p className="flex items-start gap-1.5 px-4 pb-2.5 text-[11px] leading-relaxed text-danger sm:px-6 sm:pb-4">
            <WarningCircle size={13} weight="regular" className="mt-px shrink-0" />
            {error ?? room.lastError}
          </p>
        ) : null}
      </div>
    </section>
  )
}
