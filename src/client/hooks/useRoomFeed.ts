import { useCallback, useSyncExternalStore } from 'react'

import { feedStore } from '../feed-store.js'

export function useRoomFeed(roomId: number | null) {
  const getSnapshot = useCallback(() => feedStore.snapshot(roomId), [roomId])
  const events = useSyncExternalStore(feedStore.subscribe, getSnapshot, getSnapshot)

  return { events }
}
