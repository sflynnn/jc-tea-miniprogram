/**
 * 积分相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 积分记录
export interface PointsRecord {
  id: number;
  pointsType: string; // 积分类型
  pointsTypeDisplay: string; // 积分类型显示名称
  points: number; // 积分数量（正数为获得，负数为消费）
  beforeCurrentPoints: number; // 操作前当前积分
  afterCurrentPoints: number; // 操作后当前积分
  beforeTotalPoints: number; // 操作前总积分
  afterTotalPoints: number; // 操作后总积分
  reason?: string; // 原因
  referenceType?: string; // 关联类型
  referenceId?: string; // 关联ID
  operator?: string; // 操作人
  source?: string; // 来源
  remark?: string; // 备注
  createdAt: string; // 创建时间
}

// 积分历史列表响应
export interface PointsHistoryResponse {
  list: PointsRecord[];
  total: number;
  page: number;
  pageSize: number;
}

// 积分汇总
export interface PointsSummary {
  totalEarned: number; // 总获得积分
  totalSpent: number; // 总消费积分
  totalTransactions: number; // 总交易次数
  checkinPoints: number; // 签到积分
  activityPoints: number; // 活动积分
  manualPoints: number; // 手动调整积分
  netPoints: number; // 净积分
  periodDays: number; // 统计周期天数
}

// 积分类型选项
export interface PointsTypeOption {
  value: string;
  label: string;
}

/**
 * 获取积分历史
 */
export function getPointsHistory(params?: {
  days?: number;
  pointsType?: string;
  page?: number;
  pageSize?: number;
}): Promise<ApiResponse<PointsHistoryResponse>> {
  return request.get<PointsHistoryResponse>("/miniprogram/app/points/history/", {
    days: params?.days || 30,
    pointsType: params?.pointsType,
    page: params?.page || 1,
    pageSize: params?.pageSize || 20,
  });
}

/**
 * 获取积分汇总
 */
export function getPointsSummary(days?: number): Promise<ApiResponse<PointsSummary>> {
  return request.get<PointsSummary>("/miniprogram/app/points/summary/", {
    days: days || 30,
  });
}

/**
 * 获取积分类型选项
 */
export function getPointsTypes(): Promise<ApiResponse<PointsTypeOption[]>> {
  return request.get<PointsTypeOption[]>("/miniprogram/app/points/types/");
}

