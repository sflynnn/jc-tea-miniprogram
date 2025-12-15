/**
 * 优惠券相关API服务
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 优惠券模板接口类型定义
export interface CouponTemplate {
  id: number;
  name: string;
  description: string;
  couponType: number; // 1=满减券，2=折扣券，3=新人券
  couponTypeDisplay: string;
  minAmount: number | string; // API可能返回number或string
  discountAmount: number | string; // API可能返回number或string
  discountRate: number | string; // API可能返回number或string
  /** 后端返回的可发放标记（兼容旧字段） */
  canIssue?: number;
  /** 折扣券最大优惠金额，可为null */
  maxDiscount?: number | string | null;
  /** 积分兑换所需积分 */
  pointsRequired?: number | null;
  /** 优惠文案，如“满100减10”“8折” */
  discountText?: string;
  /** 是否可领取（0/1），替代 canIssue */
  canReceive?: number;
  validDays: number;
}

// 用户优惠券接口类型定义
export interface UserCoupon {
  id: number;
  userId?: number;
  userNickname?: string;
  templateId?: number;
  templateName: string;
  couponType: number;
  couponTypeDisplay: string;
  minAmount: number | string; // API可能返回number或string
  discountAmount: number | string; // API可能返回number或string
  discountRate: number | string; // API可能返回number或string
  maxDiscount?: string | null;
  status: number; // 1=可使用，2=已使用，3=已过期
  statusDisplay: string;
  source?: string;
  sourceDisplay?: string;
  receivedAt?: string;
  expireAt: string;
  usedAt?: string | null;
  orderId?: string;
  actualDiscountAmount?: string;
  issuedBy?: string;
  issueReason?: string;
  isExpired?: number;
  isDeleted?: number; // 删除标记
  isAvailable: number;
  isActive?: number; // 激活状态
  daysRemaining: number;
  discountText?: string; // 用于UI显示的优惠文案
  expectedDiscount?: string; // 预计优惠金额（针对当前订单）
  createdAt?: string;
}

// 优惠券汇总统计
export interface CouponSummary {
  totalCount: number;
  availableCount: number;
  usedCount: number;
  expiredCount: number;
  totalSavedAmount: string;
  nearExpireCount?: number;
}

// 可领取优惠券列表响应
export interface CouponTemplatesResponse {
  templates: CouponTemplate[];
  count: number;
}

// 我的优惠券列表响应
export interface MyCouponsResponse {
  coupons: UserCoupon[];
  summary: CouponSummary;
}

// 可用优惠券响应
export interface AvailableCouponsResponse {
  availableCoupons: UserCoupon[];
  bestCoupon: {
    couponId: number;
    maxDiscount: string;
  };
}

// 即将过期优惠券响应
export interface ExpiringSoonResponse {
  coupons: UserCoupon[];
  count: number;
  days: number;
}

// 我的优惠券查询参数
export interface MyCouponsParams {
  status?: number; // 1=可使用，2=已使用，3=已过期
  includeExpired?: string; // 1=包含，0=不包含
}

// 可用优惠券查询参数
export interface AvailableCouponsParams {
  orderAmount: number;
  productIds?: number[];
  categoryIds?: number[];
}

// 验证优惠券请求参数
export interface ValidateCouponParams {
  orderAmount: number;
  productIds?: number[];
  categoryIds?: number[];
}

// 使用优惠券请求参数
export interface UseCouponParams {
  orderId: string;
  orderAmount: number;
  productIds?: number[];
  categoryIds?: number[];
}

// 即将过期优惠券查询参数
export interface ExpiringSoonParams {
  days?: number;
}

// 验证优惠券响应
export interface ValidateCouponResponse {
  canUse: number;
  expectedDiscount: string;
}

// 使用优惠券响应
export interface UseCouponResponse {
  discountAmount: string;
  orderId: string;
}

class CouponsApi {
  private readonly baseUrl = "/miniprogram/app/coupons";

  /**
   * 获取可领取优惠券列表
   */
  public async getTemplates(options?: {
    skipDuplicateCheck?: boolean;
    skipCache?: boolean;
    useCache?: boolean;
    cacheTime?: number;
  }): Promise<ApiResponse<CouponTemplatesResponse>> {
    return request.get<CouponTemplatesResponse>(`${this.baseUrl}/templates/`, undefined, {
      useCache: options?.useCache ?? true,
      cacheTime: options?.cacheTime ?? 2 * 60 * 1000, // 2分钟缓存
      skipDuplicateCheck: options?.skipDuplicateCheck,
      skipCache: options?.skipCache,
    });
  }

  /**
   * 获取优惠券模板详情
   */
  public async getTemplateDetail(id: number): Promise<ApiResponse<CouponTemplate>> {
    return request.get<CouponTemplate>(`${this.baseUrl}/templates/${id}/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
    });
  }

  /**
   * 领取优惠券
   */
  public async receiveCoupon(templateId: number): Promise<ApiResponse<UserCoupon>> {
    return request.post<UserCoupon>(`${this.baseUrl}/templates/${templateId}/receive/`);
  }

  /**
   * 获取我的优惠券列表
   */
  public async getMyCoupons(
    params?: MyCouponsParams,
    options?: { skipDuplicateCheck?: boolean; skipCache?: boolean }
  ): Promise<ApiResponse<MyCouponsResponse>> {
    return request.get<MyCouponsResponse>(`${this.baseUrl}/my-coupons/`, params, {
      useCache: true,
      cacheTime: 1 * 60 * 1000, // 1分钟缓存
      skipDuplicateCheck: options?.skipDuplicateCheck,
      skipCache: options?.skipCache,
    });
  }

  /**
   * 获取我的优惠券详情
   */
  public async getMyCouponDetail(id: number): Promise<ApiResponse<UserCoupon>> {
    return request.get<UserCoupon>(`${this.baseUrl}/my-coupons/${id}/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
    });
  }

  /**
   * 获取可用优惠券（下单时）
   */
  public async getAvailableCoupons(
    params: AvailableCouponsParams
  ): Promise<ApiResponse<AvailableCouponsResponse>> {
    // 规范化数组参数，避免传入字符串时被编码为 ["1","2"]
    const normalizeList = (value?: number[] | string): number[] | undefined => {
      if (value === undefined || value === null) return undefined;
      if (Array.isArray(value)) return value;
      if (typeof value === "string") {
        // 尝试解码 URL 编码（如 "%5B80%5D"）
        let str = value;
        try {
          str = decodeURIComponent(value);
        } catch (_e) {
          // ignore decode error
        }
        try {
          const parsed = JSON.parse(str);
          if (Array.isArray(parsed)) {
            // 将字符串数字转换为 number
            return parsed.map((item) => Number(item)).filter((n) => !Number.isNaN(n));
          }
          return undefined;
        } catch (_e) {
          return undefined;
        }
      }
      return undefined;
    };

    const productIds = normalizeList(params.productIds);
    const categoryIds = normalizeList(params.categoryIds);

    const queryParts: string[] = [];
    queryParts.push(`orderAmount=${encodeURIComponent(params.orderAmount)}`);
    if (productIds && productIds.length > 0) {
      // 服务端期望同名多值参数，如 productIds=1&productIds=2
      productIds.forEach((id) => {
        queryParts.push(`productIds=${encodeURIComponent(id)}`);
      });
    }
    if (categoryIds && categoryIds.length > 0) {
      categoryIds.forEach((id) => {
        queryParts.push(`categoryIds=${encodeURIComponent(id)}`);
      });
    }

    const urlWithQuery = `${this.baseUrl}/available/${queryParts.length ? "?" + queryParts.join("&") : ""}`;

    // 直接构造查询字符串，避免数组被当作字符串编码成 %5B...%5D
    return request.get<AvailableCouponsResponse>(urlWithQuery, undefined);
  }

  /**
   * 验证优惠券可用性
   */
  public async validateCoupon(
    couponId: number,
    params: ValidateCouponParams
  ): Promise<ApiResponse<ValidateCouponResponse>> {
    return request.post<ValidateCouponResponse>(
      `${this.baseUrl}/my-coupons/${couponId}/validate/`,
      params
    );
  }

  /**
   * 使用优惠券
   */
  public async useCoupon(
    couponId: number,
    params: UseCouponParams
  ): Promise<ApiResponse<UseCouponResponse>> {
    return request.post<UseCouponResponse>(`${this.baseUrl}/my-coupons/${couponId}/use/`, params);
  }

  /**
   * 获取优惠券汇总统计
   */
  public async getSummary(options?: {
    skipDuplicateCheck?: boolean;
    skipCache?: boolean;
  }): Promise<ApiResponse<CouponSummary>> {
    return request.get<CouponSummary>(`${this.baseUrl}/summary/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
      skipDuplicateCheck: options?.skipDuplicateCheck,
      skipCache: options?.skipCache,
    });
  }

  /**
   * 获取即将过期的优惠券
   */
  public async getExpiringSoon(
    params?: ExpiringSoonParams
  ): Promise<ApiResponse<ExpiringSoonResponse>> {
    return request.get<ExpiringSoonResponse>(`${this.baseUrl}/expiring-soon/`, params, {
      useCache: true,
      cacheTime: 2 * 60 * 1000, // 2分钟缓存
    });
  }

  /**
   * 获取优惠券类型显示文本
   */
  public getCouponTypeText(type: number): string {
    const typeMap: Record<number, string> = {
      1: "满减券",
      2: "折扣券",
      3: "新人券",
    };
    return typeMap[type] || "未知类型";
  }

  /**
   * 获取优惠券状态显示文本
   */
  public getCouponStatusText(status: number): string {
    const statusMap: Record<number, string> = {
      1: "可使用",
      2: "已使用",
      3: "已过期",
    };
    return statusMap[status] || "未知状态";
  }

  /**
   * 安全地将值转换为数字
   */
  private toNumber(value: number | string | undefined): number {
    if (typeof value === "number") return value;
    if (typeof value === "string") return parseFloat(value) || 0;
    return 0;
  }

  /**
   * 安全地将值转换为字符串
   */
  private toString(value: number | string | undefined): string {
    if (value === undefined || value === null) return "";
    return String(value);
  }

  /**
   * 格式化优惠券显示文案
   */
  public formatDiscountText(coupon: UserCoupon | CouponTemplate): string {
    const { couponType, discountAmount, discountRate, minAmount } = coupon;

    switch (couponType) {
      case 1: // 满减券
        return `满${this.toString(minAmount)}减${this.toString(discountAmount)}`;
      case 2: // 折扣券
        const discount = Math.floor(this.toNumber(discountRate) * 10);
        return `${discount}折券`;
      case 3: // 新人券
        return `新人专享${this.toString(discountAmount)}元`;
      default:
        return `优惠${this.toString(discountAmount)}元`;
    }
  }

  /**
   * 计算优惠券剩余天数
   */
  public calculateDaysRemaining(expireAt: string): number {
    const expireDate = new Date(expireAt);
    const now = new Date();
    const diffTime = expireDate.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  /**
   * 判断优惠券是否即将过期（7天内）
   */
  public isExpiringSoon(expireAt: string, days: number = 7): boolean {
    const remaining = this.calculateDaysRemaining(expireAt);
    return remaining <= days && remaining > 0;
  }

  /**
   * 判断优惠券是否已过期
   */
  public isExpired(expireAt: string): boolean {
    const expireDate = new Date(expireAt);
    const now = new Date();
    return expireDate.getTime() < now.getTime();
  }
}

// 导出单例实例
export const couponsApi = new CouponsApi();
export default couponsApi;
