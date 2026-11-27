export interface ApiErrorBody {
  error: {
    code: string
    message: string
  }
}

export interface AuthMeResponse {
  authenticated: boolean
  expiresAt?: number
}

export interface LoginResponse {
  authenticated: boolean
  expiresAt: number
}

export type BiliLoginSource = 'qr' | 'env' | 'none'

export interface BiliStatus {
  loggedIn: boolean
  uid: number | null
  uname: string | null
  face: string | null
  source: BiliLoginSource
  needsReauth: boolean
  /** 是否持有 refresh_token；没有时 Cookie 到期只能重新扫码 */
  hasRefreshToken: boolean
  updatedAt: number | null
}

export interface BiliQrStartResponse {
  handle: string
  image: string
  expiresAt: number
}

export type BiliQrStatus = 'waiting' | 'scanned' | 'success' | 'expired' | 'error'

export interface BiliQrPollResponse {
  status: BiliQrStatus
  message: string
  account?: BiliStatus
}

export type BiliRefreshStatus = 'fresh' | 'refreshed' | 'skipped' | 'needs-reauth' | 'throttled'

export interface BiliRefreshResponse {
  status: BiliRefreshStatus
  message: string
  checkedAt: number
  account: BiliStatus
}

export type EventType = 'danmaku' | 'superchat' | 'gift' | 'guard' | 'enter' | 'follow'

export interface EventMedal {
  level: number
  name: string
  anchorUname?: string
  color?: string
}

export interface EventEmoticon {
  url: string
  width: number
  height: number
}

export interface EventUser {
  uid: number
  uname: string
  face?: string
  guardLevel: number
  isAdmin?: boolean
  medal?: EventMedal
}

export interface NormalizedEvent {
  v: 1
  id: string
  roomId: number
  type: EventType
  ts: number
  receivedAt: number
  user: EventUser
  text: string
  color?: string
  /**
   * 金额：礼物为金瓜子总额（100 金瓜子 = 1 电池 = 0.1 元），
   * 醒目留言与上舰为元（1 元 = 10 电池）；银瓜子礼物不带金额。
   * 界面与 CSV 导出统一折算成电池。
   */
  price?: number
  emoticons?: Record<string, EventEmoticon>
  /** 直播消息里的 upower/装扮表情唯一标识，用于补齐图片地址 */
  emoticonUnique?: string
  extra?: {
    giftName?: string
    num?: number
    guardName?: string
    duration?: number
  }
}

export type RoomConnectionState =
  | 'idle'
  | 'resolving'
  | 'connecting'
  | 'authenticating'
  | 'connected'
  | 'reconnecting'
  | 'closed'

export interface RoomSummary {
  roomId: number
  inputRoomId: number
  shortId: number
  /** 主播 uid，查询在线榜等接口时需要 */
  anchorUid: number
  title: string
  uname: string
  face: string
  cover: string
  areaName: string
  liveStatus: 0 | 1 | 2
  /** WebSocket ONLINE_RANK_COUNT 的在线用户数；未收到时为 null */
  onlineUsers: number | null
  /** 看过人数（WATCHED_CHANGE / getInfoByRoom.watched_show） */
  watched: number | null
  connection: RoomConnectionState
  messageRate: number
  addedAt: number
  lastEventAt: number | null
  lastError?: string
}

/** 某一天各类型事件的真实条数（按落盘记录统计，与前端已加载量无关） */
export type EventTypeCounts = Record<EventType, number>

export interface RoomCountsResponse {
  date: string
  counts: EventTypeCounts
}

export interface RoomHistoryResponse {
  date: string
  events: NormalizedEvent[]
  /** 继续往前翻的游标（本页最早事件的 ts），null 表示没有更早记录 */
  nextBefore: number | null
  hasMore: boolean
}

export interface RoomDatesResponse {
  dates: Array<{ date: string; size: number }>
}

/** 在线榜里的单个观众 */
export interface RoomRankItem {
  rank: number
  uid: number
  uname: string
  face: string
  /** 贡献值；在线榜里通常为 0 */
  score: number
  guardLevel: number
  medalName?: string
  medalLevel?: number
}

export interface RoomRankResponse {
  roomId: number
  /** 接口返回的在线观众数；房间隐藏该数据时为 null */
  onlineNum: number | null
  items: RoomRankItem[]
  page: number
  pageSize: number
  hasMore: boolean
}

