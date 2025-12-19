/**
 * 会员等级相关API服务
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// ==================== 类型定义 ====================

// 等级进度 - 当前/下一等级简要（teaProjects-fix OpenAPI）
export interface LevelProgressLevel {
  name: string;
  code: string;
  order: number;
  discountRate?: number;
  icon?: string;
  color?: string;
}

// 等级进度 - 进度数据（基于积分的单一升级条件）
export interface LevelProgressProgress {
  currentPoints: number;
  requiredPoints: number;
  progressPercent: number;
  pointsNeeded: number;
  isMaxLevel: number;
}

// 等级进度响应 data
export interface LevelProgress {
  currentLevel: LevelProgressLevel;
  nextLevel: LevelProgressLevel | null;
  progress: LevelProgressProgress;
}

// 会员等级信息
export interface MemberLevel {
  id: number;
  name: string; // 等级名称，如 "普通会员"
  code: string; // 等级代码，如 "normal"
  levelOrder: number; // 等级顺序，用于排序
  discountRate: number; // 折扣率，1.0 表示无折扣，0.95 表示95折
  discountText: string; // 折扣描述，如 "95折"
  upgradePoints: number; // 升级所需积分
  upgradeAmount: number; // 升级所需消费金额
  description: string; // 等级描述
  icon: string; // 图标类名
  color: string; // 等级颜色
  backgroundColor: string; // 背景色
  benefits: string[]; // 权益列表
}

// 等级列表响应
export interface LevelsListResponse {
  levels: MemberLevel[];
  totalCount?: number;
}

// ==================== API 服务类 ====================

class LevelsApi {
  private readonly BASE_PATH = "/miniprogram/app/levels";

  /**
   * 获取会员等级列表
   * GET /api/miniprogram/app/levels/
   */
  public async getLevelsList(): Promise<ApiResponse<LevelsListResponse>> {
    return request.get<LevelsListResponse>(`${this.BASE_PATH}/`, undefined, {
      useCache: true,
      cacheTime: 30 * 60 * 1000, // 30分钟缓存
    });
  }

  /**
   * 获取等级进度
   * GET /api/miniprogram/app/levels/progress/
   */
  public async getLevelProgress(): Promise<ApiResponse<LevelProgress>> {
    return request.get<LevelProgress>(`${this.BASE_PATH}/progress/`);
  }
}

// 导出单例
export const levelsApi = new LevelsApi();
export default levelsApi;
