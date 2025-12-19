/**
 * 签到相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 签到请求参数
export interface CheckinParams {
  location?: string; // 签到位置（可选）
}

// 签到结果
export interface CheckinResult {
  continuousDays: number; // 连续签到天数
  totalCheckinDays: number; // 总签到天数
  basePoints: number; // 基础积分
  bonusPoints: number; // 奖励积分
  totalPoints: number; // 总积分
  hasSpecialReward: boolean; // 是否有特殊奖励
  specialRewardDesc?: string; // 特殊奖励描述
  pointsInfo?: any; // 积分信息
  levelUpgrade?: any; // 等级升级信息
}

// 签到统计
export interface CheckinStats {
  totalCheckins: number; // 总签到次数
  totalPoints: number; // 总积分
  maxContinuous: number; // 最大连续签到天数
  checkinRate: number; // 签到率
  periodDays: number; // 统计周期天数
  todayChecked: 0 | 1; // 今日是否已签到
  todayPoints: number; // 今日获得积分
  todayReward: string; // 今日奖励
}

// 签到历史记录
export interface CheckinRecord {
  id: number;
  checkinDate: string; // 签到日期
  checkinTime: string; // 签到时间
  continuousDays: number; // 连续签到天数
  basePoints: number; // 基础积分
  bonusPoints: number; // 奖励积分
  totalPoints: number; // 总积分
  hasSpecialReward: boolean; // 是否有特殊奖励
  specialRewardDesc?: string; // 特殊奖励描述
  createdAt: string; // 创建时间
}

// 签到历史列表响应
export interface CheckinHistoryResponse {
  list: CheckinRecord[];
  total: number;
  page: number;
  pageSize: number;
  hasNext: boolean;
}

/**
 * 用户签到
 */
export function checkin(params?: CheckinParams): Promise<ApiResponse<CheckinResult | null>> {
  return request.post<CheckinResult | null>("/miniprogram/app/checkin/", params);
}

/**
 * 获取签到统计
 */
export function getCheckinStats(days?: number): Promise<ApiResponse<CheckinStats>> {
  return request.get<CheckinStats>("/miniprogram/app/checkin/", {
    days: days || 30,
  });
}

/**
 * 获取签到历史
 */
export function getCheckinHistory(params?: {
  days?: number;
  page?: number;
  pageSize?: number;
}): Promise<ApiResponse<CheckinHistoryResponse>> {
  return request.get<CheckinHistoryResponse>("/miniprogram/app/checkin/history/", {
    days: params?.days || 30,
    page: params?.page || 1,
    pageSize: params?.pageSize || 20,
  });
}

