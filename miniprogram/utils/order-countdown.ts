/**
 * 订单倒计时工具函数
 * 用于处理待付款订单的15分钟倒计时
 */

/**
 * 计算订单剩余支付时间（秒）
 * @param createdAt 订单创建时间（ISO 8601 格式字符串）
 * @param timeoutMinutes 超时分钟数，默认15分钟
 * @returns 剩余秒数，如果已超时返回0
 */
export function calculateRemainingTime(
  createdAt: string,
  timeoutMinutes: number = 15
): number {
  if (!createdAt) {
    console.warn("订单创建时间为空，无法计算剩余时间");
    return 0;
  }

  const createTime = new Date(createdAt).getTime();
  
  // 检查时间解析是否有效
  if (isNaN(createTime)) {
    console.error("订单创建时间解析失败:", createdAt);
    return 0;
  }

  const timeoutTime = createTime + timeoutMinutes * 60 * 1000;
  const now = Date.now();
  const remaining = Math.floor((timeoutTime - now) / 1000);

  // 添加调试日志
  if (remaining <= 0) {
    console.log("订单已超时:", {
      createdAt,
      createTime: new Date(createTime).toLocaleString(),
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
 * @param createdAt 订单创建时间
 * @param timeoutMinutes 超时分钟数，默认15分钟
 * @returns 是否已超时
 */
export function isOrderTimeout(
  createdAt: string,
  timeoutMinutes: number = 15
): boolean {
  return calculateRemainingTime(createdAt, timeoutMinutes) <= 0;
}

