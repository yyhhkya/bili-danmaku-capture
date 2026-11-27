/**
 * 礼物与打赏金额的单位换算。
 *
 * B 站礼物的 price / total_coin 以金瓜子记账，醒目留言与上舰的 price 是元：
 * 1 元 = 1000 金瓜子 = 10 电池，1 电池 = 100 金瓜子 = 0.1 元。
 * 界面与导出统一按电池展示，因此只在读取时做折算。
 */
export const COINS_PER_YUAN = 1000
export const COINS_PER_BATTERY = 100
export const BATTERY_PER_YUAN = 10

export function coinsToYuan(coins: number): number {
  return coins / COINS_PER_YUAN
}

export function coinsToBattery(coins: number): number {
  return coins / COINS_PER_BATTERY
}

export function yuanToBattery(yuan: number): number {
  return yuan * BATTERY_PER_YUAN
}
