import { CaretDown } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState } from 'react'

import type { RoomRankResponse } from '../../shared/types.js'
import { fetchRank } from '../api.js'
import { formatCount } from '../lib/format.js'

interface Props {
  roomId: number
  onlineUsers: number | null
  /** compact 用于移动端收起条，metric 用于指标网格 */
  variant?: 'compact' | 'metric'
}

function RankSkeleton() {
  return (
    <div className="space-y-1 px-3 py-2">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="flex items-center gap-2">
          <div className="h-3 w-3 animate-pulse rounded bg-ink-800" />
          <div className="size-6 animate-pulse rounded-full bg-ink-800" />
          <div className="h-2.5 flex-1 animate-pulse rounded bg-ink-800" />
          <div className="h-2.5 w-8 animate-pulse rounded bg-ink-800" />
        </div>
      ))}
    </div>
  )
}

export function OnlineRankBubble({ roomId, onlineUsers, variant = 'metric' }: Props) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<RoomRankResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const requestRef = useRef(0)

  const load = useCallback(() => {
    const token = ++requestRef.current
    setLoading(true)
    setError(null)
    fetchRank(roomId)
      .then((result) => {
        if (token === requestRef.current) setData(result)
      })
      .catch((cause: unknown) => {
        if (token !== requestRef.current) return
        setError(cause instanceof Error ? cause.message : '读取在线榜失败')
      })
      .finally(() => {
        if (token === requestRef.current) setLoading(false)
      })
  }, [roomId])

  useEffect(() => {
    setOpen(false)
    setData(null)
    setError(null)
    setLoading(false)
    requestRef.current += 1
  }, [roomId])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const count = data?.onlineNum ?? onlineUsers
  const items = data?.items ?? []

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) load()
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="查看在线榜"
        title="查看在线榜"
        className={`inline-flex items-center gap-1 rounded-full border border-line bg-ink-850 font-mono text-zinc-200 transition-colors hover:border-line-strong hover:text-zinc-100 active:scale-[0.98] ${
          variant === 'metric' ? 'mt-1 px-2.5 py-0.5 text-sm' : 'px-2 py-0.5 text-sm'
        }`}
      >
        {count !== null ? formatCount(count) : '—'}
        <CaretDown
          size={10}
          weight="bold"
          className={`text-zinc-500 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="在线榜"
          className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)]"
        >
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="text-[11px] text-zinc-300">在线榜</span>
            <span className="font-mono text-[10px] text-zinc-600">
              {count !== null ? `${formatCount(count)} 人在线` : '在线人数未公开'}
            </span>
          </div>

          {loading && !data ? (
            <RankSkeleton />
          ) : error ? (
            <div className="px-3 py-4">
              <p className="text-[11px] leading-relaxed text-danger">{error}</p>
              <button
                type="button"
                onClick={load}
                className="mt-2 rounded-md border border-line px-2 py-1 text-[10px] text-zinc-400 transition-colors hover:border-line-strong hover:text-zinc-100"
              >
                重试
              </button>
            </div>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-[11px] text-zinc-600">
              房间未公开在线榜
            </p>
          ) : (
            <ul className="max-h-[min(60vh,20rem)] divide-y divide-line/50 overflow-y-auto">
              {items.map((item) => (
                <li key={item.uid} className="flex items-center gap-2 px-3 py-1.5">
                  <span className="w-4 shrink-0 text-right font-mono text-[10px] text-zinc-600">
                    {item.rank}
                  </span>
                  {item.face ? (
                    <img
                      src={item.face}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="size-6 shrink-0 rounded-full object-cover"
                    />
                  ) : (
                    <span className="size-6 shrink-0 rounded-full bg-ink-800" />
                  )}
                  <span className="min-w-0 flex-1 truncate text-[11px] text-zinc-300">
                    {item.uname}
                  </span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-500">
                    {formatCount(item.score)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  )
}
