import assert from 'node:assert/strict'
import test from 'node:test'

import { formatBattery, formatPrice } from '../src/client/lib/format.js'
import { coinsToBattery, coinsToYuan } from '../src/shared/pricing.js'

test('金瓜子折算元与电池', () => {
  assert.equal(coinsToYuan(1000), 1)
  assert.equal(coinsToYuan(100), 0.1)
  assert.equal(coinsToBattery(100), 1)
  assert.equal(coinsToBattery(250), 2.5)
})

test('礼物金额按电池展示，其余按元', () => {
  // 粉丝团灯牌：100 金瓜子 = 1 电池
  assert.equal(formatBattery(100), '1 电池')
  assert.equal(formatBattery(1000), '10 电池')
  assert.equal(formatBattery(250), '2.5 电池')
  assert.equal(formatBattery(0), null)
  assert.equal(formatBattery(undefined), null)
  assert.equal(formatPrice(30), '30')
  assert.equal(formatPrice(198), '198')
})
