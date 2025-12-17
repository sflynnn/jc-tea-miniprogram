/**
 * 支付相关API服务
 * 基于 orders_miniprogram_api_openapi.json 文档实现
 */

import request from "../request";
import type { ApiResponse, PaginationData } from "../../types/api";

// ==================== 类型定义 ====================

// 支付方式枚举
export type PaymentMethod = "wechat" | "alipay" | "cash" | "balance";

// 支付状态枚举
export type PaymentStatus = "pending" | "success" | "failed" | "refunded";

// 支付记录
export interface MiniProgramPayment {
  id: number;
  paymentNo: string;
  paymentMethod: PaymentMethod;
  amount: string;
  status: PaymentStatus;
  transactionId: string;
  createdAt: string;
  updatedAt: string;
  isActive: number; // 0或1
  isDeleted: number; // 0或1
}

// 支付详情（扩展支付记录，包含订单号）
export interface MiniProgramPaymentDetail extends MiniProgramPayment {
  orderNo: string;
}

// 支付列表响应（标准分页：list/total/page/pageSize）
export interface MiniProgramPaymentListResponse extends PaginationData<MiniProgramPayment> {
  list: MiniProgramPayment[];
  total: number;
  page: number;
  pageSize: number;
}

// 支付列表请求参数（标准分页）
export interface PaymentListParams {
  page?: number; // 页码，默认1，minimum: 1
  pageSize?: number; // 每页数量，默认10，minimum: 1, maximum: 100
  search?: string; // 搜索：paymentNo/transactionId/orderNo
  ordering?: string; // 排序字段：createdAt,amount,status，支持前缀 - 表示倒序
  paymentMethod?: PaymentMethod; // 支付方式
  status?: PaymentStatus; // 支付状态
  orderNo?: string; // 订单号（模糊）
  amountMin?: number; // 最小支付金额
  amountMax?: number; // 最大支付金额
  paymentNo?: string; // 支付单号（模糊）
  transactionId?: string; // 第三方交易号（模糊）
}

// 创建支付记录请求
export interface MiniProgramPaymentCreate {
  orderNo: string; // 必填
  paymentMethod: PaymentMethod; // 必填
  amount?: number; // 可选
}

// 创建支付记录响应
export interface MiniProgramPaymentCreateResponse {
  payment: MiniProgramPaymentDetail;
  // 如已接入微信支付，可由后端返回调起微信支付所需参数
  payInfo?: {
    timeStamp: string;
    nonceStr: string;
    package: string;
    signType: string;
    paySign: string;
  };
  mockParams?: {
    paymentNo: string;
    amount: string;
    paymentMethod: string;
  };
}

// 模拟支付成功请求
export interface MiniProgramPaymentMockSuccess {
  transactionId?: string;
}

// ==================== API 服务类 ====================

class PaymentsApi {
  private readonly BASE_PATH = "/orders/app/payments";

  /**
   * 获取支付记录列表
   * GET /api/orders/app/payments/
   * 标准分页响应：list/total/page/pageSize
   */
  public async getPaymentList(
    params?: PaymentListParams
  ): Promise<ApiResponse<MiniProgramPaymentListResponse>> {
    return request.get<MiniProgramPaymentListResponse>(`${this.BASE_PATH}/`, params, {
      useCache: false, // 支付记录不缓存，保证数据实时性
      showLoading: true,
    });
  }

  /**
   * 获取支付记录详情
   * GET /api/orders/app/payments/{id}/
   */
  public async getPaymentDetail(
    id: number
  ): Promise<ApiResponse<MiniProgramPaymentDetail>> {
    return request.get<MiniProgramPaymentDetail>(`${this.BASE_PATH}/${id}/`, undefined, {
      useCache: true,
      cacheTime: 2 * 60 * 1000, // 2分钟缓存
      showLoading: true,
    });
  }

  /**
   * 创建支付记录
   * POST /api/orders/app/payments/
   * 创建待支付记录（当前未接微信支付，后续可配合 mock_success 走通支付完成）
   */
  public async createPayment(
    data: MiniProgramPaymentCreate
  ): Promise<ApiResponse<MiniProgramPaymentCreateResponse>> {
    return request.post<MiniProgramPaymentCreateResponse>(`${this.BASE_PATH}/`, data, {
      showLoading: true,
      loadingText: "创建支付中...",
      showError: false, // 不自动显示错误，由调用方处理
    });
  }

  /**
   * 模拟支付成功
   * POST /api/orders/app/payments/{id}/mock_success/
   * 测试/联调用：模拟第三方支付成功回调，使订单状态从 pending_payment -> paid
   */
  public async mockPaymentSuccess(
    id: number,
    data?: MiniProgramPaymentMockSuccess
  ): Promise<ApiResponse<import("./orders").MiniProgramOrderDetail>> {
    return request.post<import("./orders").MiniProgramOrderDetail>(
      `${this.BASE_PATH}/${id}/mock_success/`,
      data,
      {
        showLoading: true,
        loadingText: "支付处理中...",
        showError: false, // 不自动显示错误，由调用方处理
      }
    );
  }
}

// 导出单例实例
export const paymentsApi = new PaymentsApi();
export default paymentsApi;

