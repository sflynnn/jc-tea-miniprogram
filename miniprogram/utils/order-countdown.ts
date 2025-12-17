/**
 * 订单倒计时工具函数
 * 使用后端返回的 timeoutAt 绝对超时时间来计算剩余支付时间
 */

/**
 * 计算订单剩余支付时间（秒）
 * @param timeoutAt 订单超时时间（ISO 8601 格式字符串，如 2025-12-17T21:10:51.387585+08:00）
 * @returns 剩余秒数，如果已超时或无效返回0
 */
export function calculateRemainingTime(timeoutAt: string | null | undefined): number {
  if (!timeoutAt) {
    console.warn("订单超时时间为空，无法计算剩余时间");
    return 0;
  }

  const timeoutTime = new Date(timeoutAt).getTime();

  // 检查时间解析是否有效
  if (isNaN(timeoutTime)) {
    console.error("订单超时时间解析失败:", timeoutAt);
    return 0;
  }

  const now = Date.now();
  const remaining = Math.floor((timeoutTime - now) / 1000);

  // 添加调试日志
  if (remaining <= 0) {
    console.log("订单已超时:", {
      timeoutAt,
      timeoutTime: new Date(timeoutTime).toLocaleString(),
      now: new Date(now).toLocaleString(),
      remaining,
    });
  }

  return Math.max(0, remaining);
}

/**
 * 格式化倒计时显示文本
 * @param seconds 剩余秒数
 * @returns 格式化的时间文本（MM:SS）
 */
export function formatCountdownText(seconds: number): string {
  if (seconds <= 0) return "00:00";

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

/**
 * 检查订单是否已超时
 * @param timeoutAt 订单超时时间
 * @returns 是否已超时
 */
export function isOrderTimeout(
  timeoutAt: string | null | undefined
): boolean {
  return calculateRemainingTime(timeoutAt) <= 0;
}

