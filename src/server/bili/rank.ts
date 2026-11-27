import type { RoomRankItem } from '../../shared/types.js'
import { BiliApiError, type BiliHttp } from './http.js'

const RANK_URL =
  'https://api.live.bilibili.com/xlive/general-interface/v1/rank/queryContributionRank'

interface RankPayload {
  code: number
  message?: string
  data?: {
    /** 在线观众数 */
    count?: number
    /** 在线榜条目 */
    item?: unknown[]
    /** 旧版 getOnlineGoldRank 字段 */
    onlineNum?: number
    OnlineRankItem?: unknown[]
  }
}

export interface OnlineRankPage {
  onlineNum: number | null
  items: RoomRankItem[]
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asNumber(value: unknown, fallback = 0): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : fallback
}

/** 解析 queryContributionRank 的在线榜响应，字段缺失时留空而不是抛错。 */
export function parseOnlineRank(payload: unknown): OnlineRankPage {
  const body = asRecord(payload)
  const data = asRecord(body?.data)
  if (!data) return { onlineNum: null, items: [] }

  const onlineNum = Number(data.count ?? data.onlineNum)
  const rawItems = Array.isArray(data.item)
    ? data.item
    : Array.isArray(data.OnlineRankItem)
      ? data.OnlineRankItem
      : []
  const items: RoomRankItem[] = []

  for (const raw of rawItems) {
    const item = asRecord(raw)
    if (!item) continue
    const uid = asNumber(item.uid)
    const uname = asString(item.name) || asString(asRecord(asRecord(item.uinfo)?.base)?.name)
    if (uid <= 0 || !uname) continue
    const medal = asRecord(item.medal_info ?? item.medalInfo)
    const medalName = asString(medal?.medal_name) || asString(medal?.medalName)
    const medalLevel = asNumber(medal?.level)
    items.push({
      rank: asNumber(item.rank ?? item.userRank, items.length + 1),
      uid,
      uname,
      face: asString(item.face),
      score: asNumber(item.score),
      guardLevel: asNumber(item.guard_level),
      ...(medalName ? { medalName, medalLevel } : {}),
    })
  }

  return {
    onlineNum: Number.isFinite(onlineNum) && onlineNum >= 0 ? onlineNum : null,
    items,
  }
}

export async function fetchOnlineRank(
  http: BiliHttp,
  roomId: number,
  anchorUid: number,
  page = 1,
  pageSize = 20,
): Promise<OnlineRankPage> {
  const query = new URLSearchParams({
    ruid: String(anchorUid),
    room_id: String(roomId),
    page: String(page),
    page_size: String(pageSize),
    type: 'online_rank',
    switch: 'contribution_rank',
    platform: 'web',
  })
  const body = await http.getJson<RankPayload>(`${RANK_URL}?${query.toString()}`)
  if (body.code !== 0) {
    throw new BiliApiError(body.code, body.message || '读取在线榜失败', 'queryContributionRank')
  }
  return parseOnlineRank(body)
}
