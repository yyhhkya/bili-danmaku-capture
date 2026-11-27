import { useCallback, useEffect, useRef, useState } from 'react'

import type { RoomRankResponse } from '../../shared/types.js'
import { fetchRank } from '../api.js'

const REFRESH_MS = 60_000

export interface OnlineRankState {
  data: RoomRankResponse | null
  loading: boolean
  error: string | null
  reload: () => void
}

/**
 * 在线榜数据：选中房间时静默预取一次，之后每分钟刷新，
 * 打开弹层时再主动刷新，保证「在线」气泡一出现就有数字。
 */
export function useOnlineRank(roomId: number): OnlineRankState {
  const [data, setData] = useState<RoomRankResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestRef = useRef(0)

  const load = useCallback(
    (showLoading: boolean) => {
      const token = ++requestRef.current
      if (showLoading) setLoading(true)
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
    },
    [roomId],
  )

  useEffect(() => {
    requestRef.current += 1
    setData(null)
    setError(null)
    setLoading(false)
    load(true)
    const timer = window.setInterval(() => {
      if (!document.hidden) load(false)
    }, REFRESH_MS)
    return () => {
      window.clearInterval(timer)
      requestRef.current += 1
    }
  }, [load])

  const reload = useCallback(() => load(false), [load])

  return { data, loading, error, reload }
}
