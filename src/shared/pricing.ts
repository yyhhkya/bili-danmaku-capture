/**
 * 礼物金额的单位换算。
 *
 * B 站礼物的 price / total_coin 以金瓜子记账：1 元 = 1000 金瓜子，1 电池 = 100 金瓜子。
 * 醒目留言与上舰的 price 直接是元，因此折算只在礼物事件上使用。
 */
export const COINS_PER_YUAN = 1000
export const COINS_PER_BATTERY = 100

export function coinsToYuan(coins: number): number {
  return coins / COINS_PER_YUAN
}

export function coinsToBattery(coins: number): number {
  return coins / COINS_PER_BATTERY
}
