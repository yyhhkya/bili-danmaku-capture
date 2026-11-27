import assert from 'node:assert/strict'
import test from 'node:test'

import { parseOnlineRank } from '../src/server/bili/rank.js'

test('解析在线榜：昵称、贡献值与粉丝牌', () => {
  const page = parseOnlineRank({
    code: 0,
    message: 'OK',
    data: {
      count: 4,
      item: [
        {
          rank: 1,
          uid: 12016353,
          name: '一碗鱼湯',
          face: 'https://i0.hdslb.com/bfs/face/a.jpg',
          score: 1088,
          guard_level: 3,
          medal_info: { medal_name: '菊花黑', level: 33 },
        },
        {
          rank: 2,
          uid: 43567,
          name: '',
          uinfo: { base: { name: '备用昵称' } },
          face: '',
          score: '20',
          guard_level: 0,
        },
      ],
    },
  })

  assert.equal(page.onlineNum, 4)
  assert.equal(page.items.length, 2)
  assert.deepEqual(page.items[0], {
    rank: 1,
    uid: 12016353,
    uname: '一碗鱼湯',
    face: 'https://i0.hdslb.com/bfs/face/a.jpg',
    score: 1088,
    guardLevel: 3,
    medalName: '菊花黑',
    medalLevel: 33,
  })
  // 名字缺失时退回 uinfo.base.name，且没有粉丝牌时不带多余字段
  assert.equal(page.items[1]?.uname, '备用昵称')
  assert.equal(page.items[1]?.score, 20)
  assert.equal(page.items[1]?.medalName, undefined)
})

test('兼容旧版 getOnlineGoldRank 字段', () => {
  const page = parseOnlineRank({
    data: {
      onlineNum: 2,
      OnlineRankItem: [
        { userRank: 1, uid: 9, name: '旧字段', medalInfo: { medalName: '旧牌', level: 6 } },
      ],
    },
  })
  assert.equal(page.onlineNum, 2)
  assert.equal(page.items[0]?.rank, 1)
  assert.equal(page.items[0]?.medalName, '旧牌')
})

test('在线榜异常数据不抛错', () => {
  assert.deepEqual(parseOnlineRank(null), { onlineNum: null, items: [] })
  assert.deepEqual(parseOnlineRank({ code: -400, message: '房间不存在' }), {
    onlineNum: null,
    items: [],
  })
  const page = parseOnlineRank({
    data: {
      count: -1,
      item: [{ uid: 0, name: '无效' }, 'bad', { uid: 9, name: '有效' }],
    },
  })
  assert.equal(page.onlineNum, null)
  assert.deepEqual(
    page.items.map((item) => item.uid),
    [9],
  )
})
