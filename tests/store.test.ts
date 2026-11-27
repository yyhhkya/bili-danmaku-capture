import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'

import type { NormalizedEvent } from '../src/shared/types.js'
import { parseRoomIdInput } from '../src/shared/rooms.js'
import { shanghaiDateKey } from '../src/shared/time.js'
import { createLogger } from '../src/server/logger.js'
import {
  CSV_HEADER,
  JsonlStore,
  RoomRepository,
  csvEscape,
  eventToCsvRow,
} from '../src/server/monitor/store.js'
import { EmoteStore } from '../src/server/monitor/emote-store.js'

const silent = createLogger('error')

function makeEvent(
  ts: number,
  text: string,
  emoticons?: NormalizedEvent['emoticons'],
): NormalizedEvent {
  return {
    v: 1,
    id: randomUUID(),
    roomId: 1,
    type: 'danmaku',
    ts,
    receivedAt: ts,
    user: { uid: 1, uname: '测试用户', guardLevel: 0 },
    text,
    emoticons,
  }
}

function makeTypedEvent(
  ts: number,
  type: NormalizedEvent['type'],
  text = '测试',
): NormalizedEvent {
  return { ...makeEvent(ts, text), type }
}

async function withTempDir(fn: (dir: string) => Promise<void>): Promise<void> {
  const dir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'bdc-store-'))
  try {
    await fn(dir)
  } finally {
    await fs.promises.rm(dir, { recursive: true, force: true })
  }
}

test('JSONL 按北京时间日期落盘，可反向读取最近记录', async () => {
  await withTempDir(async (dir) => {
    const store = new JsonlStore(path.join(dir, 'room'), silent)
    const base = Date.UTC(2026, 10, 10, 12, 0, 0)
    const emoticons = {
      '[OH]': { url: 'https://i0.hdslb.com/bfs/live/oh.png', width: 20, height: 20 },
    }
    store.append(makeEvent(base, '第一条'))
    store.append(makeEvent(base + 1000, '[OH]', emoticons))
    await store.flush()
    await store.close()

    const date = shanghaiDateKey(base)
    assert.equal(date, '2026-11-10')
    const file = path.join(dir, 'room', `${date}.jsonl`)
    const lines = (await fs.promises.readFile(file, 'utf8')).trim().split('\n')
    assert.equal(lines.length, 2)

    const reopened = new JsonlStore(path.join(dir, 'room'), silent)
    const recent = await reopened.readRecent(date, 1)
    assert.equal(recent.length, 1)
    assert.equal(recent[0]?.text, '[OH]')
    assert.deepEqual(recent[0]?.emoticons, emoticons)

    const dates = await reopened.listDates()
    assert.deepEqual(dates.map((item) => item.date), [date])
  })
})

test('历史按时间游标反向翻页，不漏不重且能翻到开头', async () => {
  await withTempDir(async (dir) => {
    const store = new JsonlStore(path.join(dir, 'room'), silent)
    const base = Date.UTC(2026, 10, 10, 4, 0, 0)
    for (let index = 0; index < 5; index += 1) {
      store.append(makeEvent(base + index * 1000, `第 ${index} 条`))
    }
    await store.flush()
    await store.close()

    const reopened = new JsonlStore(path.join(dir, 'room'), silent)
    const date = shanghaiDateKey(base)

    const first = await reopened.readPage(date, null, 2)
    assert.deepEqual(
      first.events.map((event) => event.text),
      ['第 3 条', '第 4 条'],
    )
    assert.equal(first.hasMore, true)
    assert.equal(first.nextBefore, base + 3000)

    const second = await reopened.readPage(date, first.nextBefore, 2)
    assert.deepEqual(
      second.events.map((event) => event.text),
      ['第 1 条', '第 2 条'],
    )
    assert.equal(second.hasMore, true)
    assert.equal(second.nextBefore, base + 1000)

    const third = await reopened.readPage(date, second.nextBefore, 2)
    assert.deepEqual(third.events.map((event) => event.text), ['第 0 条'])
    assert.equal(third.hasMore, false)
    assert.equal(third.nextBefore, base)

    const end = await reopened.readPage(date, third.nextBefore, 2)
    assert.deepEqual(end.events, [])
    assert.equal(end.hasMore, false)
  })
})

test('历史翻页按类型筛选时，游标与 hasMore 只看筛选后的记录', async () => {
  await withTempDir(async (dir) => {
    const store = new JsonlStore(path.join(dir, 'room'), silent)
    const base = Date.UTC(2026, 10, 10, 4, 0, 0)
    // 弹幕与礼物交错：礼物在 index 1、5、9
    for (let index = 0; index < 10; index += 1) {
      const gift = index === 1 || index === 5 || index === 9
      const event = makeTypedEvent(base + index * 1000, gift ? 'gift' : 'danmaku')
      store.append({ ...event, text: `${gift ? '礼物' : '弹幕'} ${index}` })
    }
    await store.flush()
    await store.close()

    const reopened = new JsonlStore(path.join(dir, 'room'), silent)
    const date = shanghaiDateKey(base)

    const first = await reopened.readPage(date, null, 2, ['gift'])
    assert.deepEqual(
      first.events.map((event) => event.text),
      ['礼物 5', '礼物 9'],
    )
    assert.equal(first.hasMore, true)
    assert.equal(first.nextBefore, base + 5000)

    const second = await reopened.readPage(date, first.nextBefore, 2, ['gift'])
    assert.deepEqual(second.events.map((event) => event.text), ['礼物 1'])
    assert.equal(second.hasMore, false)

    const empty = await reopened.readPage(date, null, 2, ['superchat'])
    assert.deepEqual(empty.events, [])
    assert.equal(empty.hasMore, false)
    assert.equal(empty.nextBefore, null)

    // 不传类型时保持原有全量行为
    const all = await reopened.readPage(date, null, 2)
    assert.deepEqual(all.events.map((event) => event.text), ['弹幕 8', '礼物 9'])
    assert.equal(all.hasMore, true)
  })
})

test('按日统计类型真实条数，首次扫描后按增量维护', async () => {
  await withTempDir(async (dir) => {
    const roomDir = path.join(dir, 'room')
    const base = Date.UTC(2026, 10, 10, 4, 0, 0)
    const date = shanghaiDateKey(base)
    assert.equal(date, '2026-11-10')

    const store = new JsonlStore(roomDir, silent)
    // 连接前预热：文件还不存在，计数为零
    const primed = await store.countByType(date)
    assert.deepEqual(primed, {
      danmaku: 0,
      superchat: 0,
      gift: 0,
      guard: 0,
      enter: 0,
      follow: 0,
    })

    store.append(makeTypedEvent(base, 'danmaku'))
    store.append(makeTypedEvent(base + 1000, 'gift'))
    store.append(makeTypedEvent(base + 2000, 'gift'))
    store.append(makeTypedEvent(base + 3000, 'enter'))
    // 尚未落盘的事件也计入
    const live = await store.countByType(date)
    assert.equal(live.danmaku, 1)
    assert.equal(live.gift, 2)
    assert.equal(live.enter, 1)
    assert.equal(live.guard, 0)

    await store.flush()
    await store.close()

    // 重新打开只能靠扫文件，结果一致
    const reopened = new JsonlStore(roomDir, silent)
    const scanned = await reopened.countByType(date)
    assert.deepEqual(scanned, live)
    assert.equal((await reopened.countByType('2026-11-09')).gift, 0)
  })
})

test('CSV 转义防止公式注入与引号破坏', () => {
  assert.equal(csvEscape('普通文本'), '普通文本')
  assert.equal(csvEscape('=1+1'), "'=1+1")
  assert.equal(csvEscape('a,b'), '"a,b"')
  assert.equal(csvEscape('a"b'), '"a""b"')
  assert.equal(csvEscape('第一行\n第二行'), '"第一行\n第二行"')

  const row = eventToCsvRow(makeEvent(1_700_000_000_000, '=cmd'))
  assert.match(row, /'=cmd/)
  assert.match(row, /弹幕/)

  // 礼物按金瓜子记录，导出统一折算成电池：300 金瓜子 = 3 电池
  const gift: NormalizedEvent = {
    ...makeTypedEvent(1_700_000_000_000, 'gift'),
    text: '投喂 辣条 ×3',
    price: 300,
    extra: { giftName: '辣条', num: 3 },
  }
  assert.match(eventToCsvRow(gift), /,3,/)
  // 醒目留言按元记录：30 元 = 300 电池
  const superchat: NormalizedEvent = {
    ...makeTypedEvent(1_700_000_000_000, 'superchat'),
    text: '加油',
    price: 30,
  }
  assert.match(eventToCsvRow(superchat), /,300,/)
  assert.match(CSV_HEADER, /金额\(电池\)/)
})

test('房间配置原子写入并可读回', async () => {
  await withTempDir(async (dir) => {
    const repo = new RoomRepository(dir, silent)
    await repo.save([
      { inputRoomId: 6, realRoomId: 7734200, title: '测试', uname: '主播', addedAt: 1 },
    ])
    const loaded = await repo.load()
    assert.deepEqual(loaded, [
      { inputRoomId: 6, realRoomId: 7734200, title: '测试', uname: '主播', addedAt: 1 },
    ])
  })
})

test('解析房间号与直播间链接', () => {
  assert.equal(parseRoomIdInput(6), 6)
  assert.equal(parseRoomIdInput('5440'), 5440)
  assert.equal(parseRoomIdInput('https://live.bilibili.com/5440?broadcast_type=0'), 5440)
  assert.equal(parseRoomIdInput('https://live.bilibili.com/h5/5440'), 5440)
  assert.equal(parseRoomIdInput('abc'), null)
  assert.equal(parseRoomIdInput(-1), null)
  assert.equal(parseRoomIdInput(''), null)
  assert.equal(parseRoomIdInput(null), null)
})

test('房间表情缓存可写入读回，并过滤非法来源', async () => {
  await withTempDir(async (dir) => {
    const store = new EmoteStore(dir, silent)
    assert.deepEqual(await store.load(30866874), {})

    await store.save(30866874, {
      '[有趣]': { url: 'https://i0.hdslb.com/bfs/live/room.png', width: 162, height: 162 },
    })
    assert.deepEqual(await store.load(30866874), {
      '[有趣]': { url: 'https://i0.hdslb.com/bfs/live/room.png', width: 162, height: 162 },
    })

    await fs.promises.mkdir(path.join(dir, 'emoticons'), { recursive: true })
    await fs.promises.writeFile(
      path.join(dir, 'emoticons', '42.json'),
      JSON.stringify({
        version: 1,
        emoticons: {
          '[好]': { url: 'https://evil.example/x.png', width: 20, height: 20 },
          '[行]': { url: 'http://i0.hdslb.com/bfs/live/ok.png', width: 20, height: 20 },
          bad: { url: 'https://i0.hdslb.com/bfs/live/key.png' },
        },
      }),
      'utf8',
    )
    const filtered = await store.load(42)
    assert.deepEqual(Object.keys(filtered), ['[行]'])
    assert.equal(filtered['[行]']?.url, 'https://i0.hdslb.com/bfs/live/ok.png')
  })
})
