/**
 * 格式化工具函数
 * 用于处理金额、时间等数据的显示格式
 */

/**
 * 安全地将字符串或数字转换为数字类型
 * @param value 字符串或数字值
 * @returns 转换后的数字，如果转换失败则返回0
 */
export function safeParseNumber(value: string | number): number {
  if (typeof value === 'number') {
    return isNaN(value) ? 0 : value;
  }
  
  if (typeof value === 'string') {
    // 移除可能的货币符号和空格
    const cleanValue = value.replace(/[¥￥$\s,]/g, '');
    const parsed = parseFloat(cleanValue);
    return isNaN(parsed) ? 0 : parsed;
  }
  
  return 0;
}

/**
 * 格式化金额显示
 * @param amount 金额数值（支持字符串和数字）
 * @param unit 货币单位，默认为 '¥'
 * @param decimals 小数位数，默认为 2
 * @returns 格式化后的金额字符串
 */
export function formatMoney(amount: string | number, unit: string = '¥', decimals: number = 2): string {
  const numAmount = safeParseNumber(amount);
  return `${unit}${numAmount.toFixed(decimals)}`;
}

/**
 * 格式化大金额显示（万、千万等）
 * @param amount 金额数值（支持字符串和数字）
 * @param unit 货币单位，默认为 '¥'
 * @returns 格式化后的金额字符串
 */
export function formatLargeMoney(amount: string | number, unit: string = '¥'): string {
  const numAmount = safeParseNumber(amount);
  
  if (numAmount >= 100000000) {
    return `${unit}${(numAmount / 100000000).toFixed(1)}亿`;
  } else if (numAmount >= 10000) {
    return `${unit}${(numAmount / 10000).toFixed(1)}万`;
  } else if (numAmount >= 1000) {
    return `${unit}${(numAmount / 1000).toFixed(1)}千`;
  } else {
    return `${unit}${numAmount.toFixed(0)}`;
  }
}

/**
 * 格式化余额状态显示
 * @param status 余额状态
 * @returns 状态显示文本和颜色
 */
export function formatBalanceStatus(status: 'empty' | 'low' | 'normal' | 'high'): {
  text: string;
  color: string;
} {
  const statusMap = {
    empty: { text: '余额不足', color: '#ff4d4f' },
    low: { text: '余额较低', color: '#faad14' },
    normal: { text: '余额正常', color: '#52c41a' },
    high: { text: '余额充足', color: '#1890ff' }
  };
  
  return statusMap[status] || { text: '未知状态', color: '#666' };
}

/**
 * 格式化消费等级显示
 * @param level 消费等级
 * @returns 等级显示文本和颜色
 */
export function formatConsumptionLevel(level: 'bronze' | 'silver' | 'gold' | 'platinum'): {
  text: string;
  color: string;
  icon: string;
} {
  const levelMap = {
    bronze: { text: '青铜会员', color: '#cd7f32', icon: '🥉' },
    silver: { text: '白银会员', color: '#c0c0c0', icon: '🥈' },
    gold: { text: '黄金会员', color: '#ffd700', icon: '🥇' },
    platinum: { text: '铂金会员', color: '#e5e4e2', icon: '💎' }
  };
  
  return levelMap[level] || { text: '普通会员', color: '#666', icon: '👤' };
}

/**
 * 格式化时间显示
 * @param dateString 时间字符串
 * @param format 显示格式：'full'(完整) | 'date'(日期) | 'time'(时间) | 'relative'(相对时间)
 * @returns 格式化后的时间字符串
 */
export function formatTime(dateString: string, format: 'full' | 'date' | 'time' | 'relative' = 'full'): string {
  if (!dateString) {
    return '暂无';
  }
  
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return '无效时间';
  }
  
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  
  switch (format) {
    case 'date':
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
      
    case 'time':
      return date.toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit'
      });
      
    case 'relative':
      const seconds = Math.floor(diff / 1000);
      const minutes = Math.floor(seconds / 60);
      const hours = Math.floor(minutes / 60);
      const days = Math.floor(hours / 24);
      const months = Math.floor(days / 30);
      const years = Math.floor(days / 365);
      
      if (years > 0) return `${years}年前`;
      if (months > 0) return `${months}个月前`;
      if (days > 0) return `${days}天前`;
      if (hours > 0) return `${hours}小时前`;
      if (minutes > 0) return `${minutes}分钟前`;
      if (seconds > 0) return `${seconds}秒前`;
      return '刚刚';
      
    case 'full':
    default:
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
  }
}

/**
 * 格式化订单数量显示
 * @param count 订单数量
 * @returns 格式化后的数量字符串
 */
export function formatOrderCount(count: number): string {
  if (typeof count !== 'number' || isNaN(count)) {
    return '0笔';
  }
  
  if (count >= 10000) {
    return `${(count / 10000).toFixed(1)}万笔`;
  } else if (count >= 1000) {
    return `${(count / 1000).toFixed(1)}千笔`;
  } else {
    return `${count}笔`;
  }
}

/**
 * 计算并格式化进度条百分比
 * @param current 当前值
 * @param target 目标值
 * @returns 百分比数值 (0-100)
 */
export function formatProgressPercent(current: number, target: number): number {
  if (typeof current !== 'number' || typeof target !== 'number' || target <= 0) {
    return 0;
  }
  
  const percent = Math.min((current / target) * 100, 100);
  return Math.round(percent);
}

/**
 * 格式化用户等级进度信息
 * @param currentPoints 当前积分
 * @param currentLevel 当前等级信息
 * @returns 等级进度信息
 */
export function formatLevelProgress(
  currentPoints: number, 
  currentLevel: { name: string; code: string; discountRate: number }
): {
  levelName: string;
  discountText: string;
  nextLevelHint: string;
} {
  const discountText = `${Math.round((1 - currentLevel.discountRate) * 100)}折`;
  
  // 简化的等级判断逻辑，实际应该从后端获取等级规则
  let nextLevelHint = '继续消费提升等级';
  if (currentPoints < 1000) {
    nextLevelHint = `再消费${1000 - currentPoints}分升级`;
  } else if (currentPoints < 5000) {
    nextLevelHint = `再消费${5000 - currentPoints}分升级`;
  } else if (currentPoints < 10000) {
    nextLevelHint = `再消费${10000 - currentPoints}分升级`;
  } else {
    nextLevelHint = '已达最高等级';
  }
  
  return {
    levelName: currentLevel.name,
    discountText,
    nextLevelHint
  };
}
