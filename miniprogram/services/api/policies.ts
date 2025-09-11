/**
 * 协议政策相关API
 */

import request from '../request';
import type { ApiResponse } from '../../types/api';

// 协议详情响应类型
export interface PolicyDetailResponse {
  id: number;
  title: string;
  content: string;
  type: 'user_agreement' | 'privacy_policy';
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
  list: PolicyListItem[];
  page: number;
  pageSize: number;
  total: number;
}

export const PolicyApi = {
  /**
   * 获取协议详情
   * @param id 协议ID
   */
  getPolicyDetail(id: number): Promise<ApiResponse<PolicyDetailResponse>> {
    return request.get<PolicyDetailResponse>(`/api/miniprogram/app/privacy/policies/${id}/`, undefined, {
      showLoading: false // 禁用全局加载状态，使用组件内的加载UI
    });
  },

  /**
   * 获取协议列表
   */
  getPolicyList(): Promise<ApiResponse<PolicyListResponse>> {
    return request.get<PolicyListResponse>('/api/miniprogram/app/privacy/policies/', undefined, {
      showLoading: false // 禁用全局加载状态
    });
  },
};
