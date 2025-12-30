/**
 * 订单相关API服务
 * 基于 orders_miniprogram_api_openapi.json 文档实现
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";
import type { RefundInfo } from "./refunds";

// ==================== 类型定义 ====================

// 订单状态枚举
export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "shipped"
  | "completed"
  | "cancelled"
  | "timeout";

// 订单列表项
export interface MiniProgramOrderListItem {
  id: number;
  orderNo: string;
  status: OrderStatus;
  statusDisplay: string;
  totalAmount: string;
  shippingFee: string;
  paidAt: string | null;
  timeoutAt: string | null;
  createdAt: string;
  canRefund?: boolean; // 是否可申请退款
  hasPendingRefund?: boolean; // 是否有待处理退款
  refundInfo?: RefundInfo | null; // 最新退款申请信息
}

// 订单商品项
export interface MiniProgramOrderItem {
  id: number;
  specificationId: number;
  specName: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
}

// 订单详情
export interface MiniProgramOrderDetail {
  id: number;
  orderNo: string;
  status: OrderStatus;
  statusDisplay: string;
  shippingFee: string;
  discountAmount: string;
  subtotalAmount: string;
  totalAmount: string;
  contactName: string;
  contactPhone: string;
  province: string;
  city: string;
  district: string;
  areaCode: string;
  addressDetail: string;
  addressFull: string;
  trackingNo: string;
  paidAt: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  timeoutAt: string | null;
  items: MiniProgramOrderItem[];
  customerNotes: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
  isActive: number; // 0或1
  isDeleted: number; // 0或1
  canRefund?: boolean; // 是否可申请退款
  hasPendingRefund?: boolean; // 是否有待处理退款
  refundInfo?: RefundInfo | null; // 最新退款申请信息
}

// 订单列表响应（兼容旧格式：orders + total，支持未来标准分页）
export interface MiniProgramOrderListResponse {
  orders?: MiniProgramOrderListItem[]; // 旧格式字段
  list?: MiniProgramOrderListItem[]; // 新格式字段
  total: number;
  page?: number;
  pageSize?: number;
}

// 订单列表请求参数
export interface OrderListParams {
  page?: number; // 页码，从1开始，默认1
  pageSize?: number; // 每页数量，默认10
  search?: string; // 搜索：orderNo/contactName/contactPhone
  ordering?: string; // 排序字段：createdAt,paidAt,status，支持前缀 - 表示倒序
  status?: OrderStatus; // 订单状态
  orderNo?: string; // 订单号（模糊）
  isTimeout?: 0 | 1; // 是否超时订单：1=是，0=否
  createdAtAfter?: string; // 创建时间（大于等于，date-time格式）
  createdAtBefore?: string; // 创建时间（小于等于，date-time格式）
}

// 订单商品项创建
export interface MiniProgramOrderItemCreate {
  specificationId: number;
  quantity: number; // minimum: 1
}

// 创建订单请求
export interface MiniProgramOrderCreate {
  addressId: number; // 必填
  items?: MiniProgramOrderItemCreate[]; // 可选，与 cartItemIds 二选一
  cartItemIds?: number[]; // 可选，与 items 二选一，用于从购物车结算
  customerNotes?: string;
  shippingFee?: number;
  couponId?: number;
}

// 取消订单请求
export interface OrderCancel {
  reason?: string;
}

// ==================== API 服务类 ====================

class OrdersApi {
  private readonly BASE_PATH = "/orders/app/orders";

  /**
   * 获取订单列表
   * GET /api/orders/app/orders/
   * 支持标准分页（page/pageSize/total/list）、过滤、搜索、排序
   */
  public async getOrderList(
    params?: OrderListParams,
    requestOptions?: Record<string, any>
  ): Promise<ApiResponse<MiniProgramOrderListResponse>> {
    return request.get<MiniProgramOrderListResponse>(`${this.BASE_PATH}/`, params, {
      useCache: false, // 订单列表不缓存，保证数据实时性
      showLoading: true,
      ...(requestOptions || {}),
    });
  }

  /**
   * 获取订单详情
   * GET /api/orders/app/orders/{id}/
   * @param id 订单ID
   * @param skipCache 是否跳过缓存，默认false
   */
  public async getOrderDetail(
    id: number,
    skipCache: boolean = false
  ): Promise<ApiResponse<MiniProgramOrderDetail>> {
    return request.get<MiniProgramOrderDetail>(`${this.BASE_PATH}/${id}/`, undefined, {
      useCache: !skipCache, // 根据skipCache决定是否使用缓存
      cacheTime: skipCache ? 0 : 2 * 60 * 1000, // 强制刷新时不缓存
      showLoading: true,
    });
  }

  /**
   * 创建订单（下单）
   * POST /api/orders/app/orders/
   */
  public async createOrder(
    data: MiniProgramOrderCreate
  ): Promise<ApiResponse<MiniProgramOrderDetail>> {
    return request.post<MiniProgramOrderDetail>(`${this.BASE_PATH}/`, data, {
      showLoading: true,
      loadingText: "创建订单中...",
      showError: false, // 不自动显示错误，由调用方处理
    });
  }

  /**
   * 取消订单
   * POST /api/orders/app/orders/{id}/cancel/
   */
  public async cancelOrder(
    id: number,
    data?: OrderCancel
  ): Promise<ApiResponse<MiniProgramOrderDetail>> {
    return request.post<MiniProgramOrderDetail>(`${this.BASE_PATH}/${id}/cancel/`, data, {
      showLoading: true,
      loadingText: "取消订单中...",
      showError: false, // 不自动显示错误，由调用方处理
    });
  }
}

// 导出单例实例
export const ordersApi = new OrdersApi();
export default ordersApi;
