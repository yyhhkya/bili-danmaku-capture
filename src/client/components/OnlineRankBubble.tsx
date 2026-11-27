import { CaretDown } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'

import type { OnlineRankState } from '../hooks/useOnlineRank.js'
import { formatCount } from '../lib/format.js'

interface Props {
  roomId: number
  onlineUsers: number | null
  /** compact 用于移动端收起条，metric 用于指标网格 */
  variant?: 'compact' | 'metric'
  rank: OnlineRankState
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

export function OnlineRankBubble({ roomId, onlineUsers, variant = 'metric', rank }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setOpen(false)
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

  const count = rank.data?.onlineNum ?? onlineUsers
  const items = rank.data?.items ?? []

  return (
    <div ref={rootRef} className="relative inline-flex">
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) rank.reload()
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="查看高能榜"
        title="查看高能榜"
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
          aria-label="高能榜"
          className="absolute left-0 top-full z-30 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-ink-900 shadow-[0_24px_60px_-24px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.05)]"
        >
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="text-[11px] text-zinc-300">高能榜</span>
            <span className="font-mono text-[10px] text-zinc-600">
              {count !== null ? `${formatCount(count)} 人在线` : '在线人数未公开'}
            </span>
          </div>

          {rank.loading && !rank.data ? (
            <RankSkeleton />
          ) : rank.error && !rank.data ? (
            <div className="px-3 py-4">
              <p className="text-[11px] leading-relaxed text-danger">{rank.error}</p>
              <button
                type="button"
                onClick={rank.reload}
                className="mt-2 rounded-md border border-line px-2 py-1 text-[10px] text-zinc-400 transition-colors hover:border-line-strong hover:text-zinc-100"
              >
                重试
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="px-3 py-5 text-center">
              <p className="text-[11px] text-zinc-600">暂无高能榜数据</p>
              <p className="mt-1 text-[10px] leading-relaxed text-zinc-700">
                高能榜按贡献计，没人打赏时为空；按观看时长的在线榜仅 B 站 App 可见。
              </p>
            </div>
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
