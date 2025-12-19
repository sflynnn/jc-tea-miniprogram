/**
 * 协议政策相关API
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 协议类别类型定义
export type PolicyCategory = "basic" | "recharge" | "activity" | "legal" | "all";

// 协议类别映射
export const PolicyCategoryMap: Record<PolicyCategory, string> = {
  basic: "基础协议",
  recharge: "充值协议",
  activity: "活动协议",
  legal: "法律协议",
  all: "全部协议",
};

// 协议详情响应类型
export interface PolicyDetailResponse {
  id: number;
  title: string;
  content: string;
  type: "user_agreement" | "privacy_policy";
  version: string;
  effectiveDate: string;
  lastUpdated: string;
}

// 协议列表项类型
export interface PolicyListItem {
  id: number;
  title: string;
  policyType: string;
  policyTypeDisplay: string;
  version: string;
  summary: string;
  isCurrent: number;
  effectiveDate: string;
  isActive: number;
}

// 协议列表响应类型
export interface PolicyListResponse {
  category: PolicyCategory;
  categoryName: string;
  policyTypes: string[];
  policies: PolicyListItem[];
  totalCount: number;
}

export const PolicyApi = {
  /**
   * 获取协议详情
   * @param id 协议ID
   */
  getPolicyDetail(id: number): Promise<ApiResponse<PolicyDetailResponse>> {
    return request.get<PolicyDetailResponse>(
      `/miniprogram/app/privacy/policies/${id}/`,
      undefined,
      {
        showLoading: false, // 禁用全局加载状态，使用组件内的加载UI
      }
    );
  },

  /**
   * 获取协议列表
   * @param categoryNames 协议类别，支持多个类别用逗号分隔或传入数组
   */
  getPolicyList(
    categoryNames?: PolicyCategory | PolicyCategory[],
    options?: {
      policyType?: string; // OpenAPI: 具体协议类型
      categoriesFlag?: string; // OpenAPI: categories=true 返回分类信息
    }
  ): Promise<ApiResponse<PolicyListResponse>> {
    let params: Record<string, any> = {};

    if (categoryNames) {
      // 支持单个类别或多个类别数组
      const categories = Array.isArray(categoryNames) ? categoryNames : [categoryNames];
      params.category = categories.join(",");
    }

    if (options?.policyType) {
      params.policyType = options.policyType;
    }
    if (options?.categoriesFlag) {
      params.categories = options.categoriesFlag;
    }

    return request.get<PolicyListResponse>("/miniprogram/app/privacy/policies/", params, {
      showLoading: false, // 禁用全局加载状态
    });
  },
};
