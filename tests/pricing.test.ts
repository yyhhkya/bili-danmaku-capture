import assert from 'node:assert/strict'
import test from 'node:test'

import { formatBatteryFromCoins, formatBatteryFromYuan } from '../src/client/lib/format.js'
import { coinsToBattery, coinsToYuan, yuanToBattery } from '../src/shared/pricing.js'

test('金瓜子与元折算电池', () => {
  assert.equal(coinsToYuan(1000), 1)
  assert.equal(coinsToBattery(100), 1)
  assert.equal(coinsToBattery(250), 2.5)
  assert.equal(yuanToBattery(30), 300)
  assert.equal(yuanToBattery(198), 1980)
})

test('所有金额按电池展示', () => {
  // 礼物：100 金瓜子 = 1 电池
  assert.equal(formatBatteryFromCoins(100), '1 电池')
  assert.equal(formatBatteryFromCoins(1000), '10 电池')
  assert.equal(formatBatteryFromCoins(250), '2.5 电池')
  assert.equal(formatBatteryFromCoins(0), null)
  assert.equal(formatBatteryFromCoins(undefined), null)
  // 醒目留言 30 元、上舰 198 元
  assert.equal(formatBatteryFromYuan(30), '300 电池')
  assert.equal(formatBatteryFromYuan(198), '1980 电池')
  assert.equal(formatBatteryFromYuan(undefined), null)
})
