/**
 * 退款相关API服务
 */

import request from "../request";
import type { ApiResponse, PaginationData } from "../../types/api";

// ==================== 类型定义 ====================

// 退款状态枚举
export type RefundStatus =
  | "pending_review" // 待审核
  | "under_review" // 审核中
  | "refunding" // 退款中
  | "refunded" // 已退款
  | "rejected" // 已拒绝
  | "cancelled"; // 已取消

// 退款原因代码枚举
export type RefundReasonCode =
  | "quality_issue" // 商品质量问题
  | "wrong_item" // 发错货
  | "not_received" // 未收到货
  | "damaged" // 商品损坏
  | "other"; // 其他

// 退款申请列表项
export interface RefundListItem {
  id: number;
  orderId: number;
  orderNo: string;
  amount: string;
  reason: string;
  reasonCode: RefundReasonCode;
  status: RefundStatus;
  statusDisplay: string;
  createdAt: string;
  updatedAt: string;
}

// 退款申请详情
export interface RefundDetail {
  id: number;
  orderId: number;
  orderNo: string;
  amount: string;
  reason: string;
  reasonCode: RefundReasonCode;
  status: RefundStatus;
  statusDisplay: string;
  rejectReason?: string; // 拒绝原因
  adminNotes?: string; // 管理员备注
  refundCompletedAt?: string; // 退款完成时间
  createdAt: string;
  updatedAt: string;
}

// 退款申请列表响应
export interface RefundListResponse extends PaginationData<RefundListItem> {}

// 退款申请列表请求参数
export interface RefundListParams {
  page?: number; // 页码，从1开始，默认1
  pageSize?: number; // 每页数量，默认10
  status?: RefundStatus; // 退款状态筛选
  ordering?: string; // 排序字段：createdAt,updatedAt,status，支持前缀 - 表示倒序
}

// 发起退款申请请求参数
export interface CreateRefundParams {
  orderId: number;
  reason: string;
  reasonCode: RefundReasonCode;
}

// 退款申请信息（用于订单详情中的refundInfo字段）
export interface RefundInfo {
  id: number;
  status: RefundStatus;
  statusDisplay: string;
  amount: string;
  reason: string;
  createdAt: string;
}

// ==================== API 服务类 ====================

class RefundsApi {
  private readonly BASE_PATH = "/orders/app/refunds";

  /**
   * 获取退款申请列表
   * GET /api/orders/app/refunds/
   */
  public async getRefundList(
    params?: RefundListParams,
    requestOptions?: Record<string, any>
  ): Promise<ApiResponse<RefundListResponse>> {
    return request.get<RefundListResponse>(`${this.BASE_PATH}/`, params, {
      useCache: false, // 退款列表不缓存，保证数据实时性
      showLoading: true,
      ...(requestOptions || {}),
    });
  }

  /**
   * 获取退款申请详情
   * GET /api/orders/app/refunds/{id}/
   */
  public async getRefundDetail(id: number): Promise<ApiResponse<RefundDetail>> {
    return request.get<RefundDetail>(`${this.BASE_PATH}/${id}/`, undefined, {
      useCache: true,
      cacheTime: 2 * 60 * 1000, // 2分钟缓存
      showLoading: true,
    });
  }

  /**
   * 发起退款申请
   * POST /api/orders/app/refunds/
   */
  public async createRefund(
    data: CreateRefundParams
  ): Promise<ApiResponse<RefundDetail>> {
    return request.post<RefundDetail>(`${this.BASE_PATH}/`, data, {
      showLoading: true,
      loadingText: "提交退款申请中...",
      showError: false, // 不自动显示错误，由调用方处理
    });
  }

  /**
   * 取消退款申请
   * POST /api/orders/app/refunds/{id}/cancel/
   */
  public async cancelRefund(id: number): Promise<ApiResponse<RefundDetail>> {
    return request.post<RefundDetail>(`${this.BASE_PATH}/${id}/cancel/`, undefined, {
      showLoading: true,
      loadingText: "取消退款申请中...",
      showError: false, // 不自动显示错误，由调用方处理
    });
  }
}

// 导出单例实例
export const refundsApi = new RefundsApi();
export default refundsApi;
