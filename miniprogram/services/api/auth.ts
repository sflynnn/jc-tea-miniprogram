/**
 * 认证相关API接口
 */

import request from "../request.js";
import type { ApiResponse } from "../../types/api.js";

// 登录响应数据类型（更新为新的用户数据结构）
export interface LoginResponse {
  user: {
    id: number;
    nickname: string;
    avatarUrl: string;
    realName: string;
    gender: number;
    phone: string;
    email: string;
    status: number;
    currentPoints: number;
    totalPoints: number;
    currentLevel: {
      name: string;
      code: string;
      discountRate: number;
    };
    todayChecked: number;
    continuousCheckinDays: number;
    hasPhone: number;
    hasEmail: number;
    // 可选的用户资料字段（后端可能返回）
    birthday?: string;
    province?: string;
    city?: string;
    district?: string;
    areaCode?: string; // 6位行政区划码
  };
  accessToken: string;
  refreshToken: string;
  isNewUser?: boolean; // 是否为新注册用户
}

// 微信登录参数
export interface WechatLoginParams {
  code: string;
  encryptedData: string;
  iv: string;
  userInfo?: {
    nickName?: string;
    avatarUrl?: string;
    gender?: number; // 0-未知，1-男，2-女
  };
  inviteCode?: string; // 邀请码（可选）
}

// 用户状态响应数据类型
export interface UserProfileResponse {
  id: number;
  nickname: string;
  avatarUrl: string;
  realName: string;
  gender: number;
  phone: string;
  email: string;
  birthday?: string;
  province?: string;
  city?: string;
  district?: string;
  areaCode?: string; // 6位行政区划码（例如：330106）
  status: number;
  currentPoints: number;
  totalPoints: number;
  currentLevel: {
    name: string;
    code: string;
    discountRate: number;
  };
  todayChecked: number;
  continuousCheckinDays: number;
  hasPhone: number;
  hasEmail: number;

  // 金额字段（支持字符串和数字类型）
  accountBalance: string | number; // 账户余额
  totalRecharge: string | number; // 累计充值金额
  totalConsumption: string | number; // 累计消费金额
  totalOrders: number; // 历史订单数量
  avgOrderAmount: string | number; // 平均订单金额（计算字段）
  balanceStatus: "empty" | "low" | "normal" | "high"; // 余额状态
  consumptionLevel: "bronze" | "silver" | "gold" | "platinum"; // 消费等级

  // 时间字段
  firstOrderTime?: string; // 首次购买时间
  lastOrderTime?: string; // 最后购买时间
  lastRechargeTime?: string; // 最后充值时间
}

// 充值记录数据类型
export interface RechargeRecord {
  id: number;
  amount: number;
  formattedAmount: string;
  rechargeMethod: string;
  rechargeMethodDisplay: string;
  status: number;
  statusDisplay: string;
  statusColor: string;
  statusIcon: string;
  orderNo: string;
  canCancel: boolean;
  expiresAt: string | null;
  remark: string;
  createdAt: string;
}

// 统计信息（根据实际返回结构）
export interface RechargeRecordsSummary {
  totalRechargeAmount: number;
  totalRechargeCount: number;
  currentBalance: number;
  formattedTotalAmount: string;
  failedCount: number;
  formattedCurrentBalance: string;
  formattedLastAmount: string;
  formattedRecentAmount: string;
  lastRechargeAmount: number;
  lastRechargeTime: string;
  pendingCount: number;
  recentDaysCount: number;
  recentRechargeAmount: number;
  recentRechargeCount: number;
  successCount: number;
}

// 充值记录响应数据类型（根据实际返回结构）
export interface RechargeRecordsResponse {
  list: RechargeRecord[];
  total: number;
  page: number;
  pageSize: number;
  summary: RechargeRecordsSummary;
}

// 创建充值订单响应数据类型
export interface CreateRechargeResponse {
  rechargeRecord: {
    id: number;
  };
  orderNo: string;
  amount: number;
  formattedAmount: string;
  rechargeMethod: string;
  rechargeMethodDisplay: string;
  status: number;
  statusDisplay: string;
  createdAt: string;
  expiresAt: string;
  paymentInfo: any; // 微信支付参数对象
  message?: string; // 响应消息
}

// 充值档次项（充值档位列表）
export interface RechargePackageItem {
  id: number;
  name: string;
  payAmount: string; // 实付金额，字符串形式 "50.00"
  bonusAmount: string; // 赠送金额，字符串形式 "0.00"
  totalAmount: string; // 到账金额，字符串形式 "50.00"
  isCustom: number; // 0固定，1自定义
  minAmount?: string | null;
  maxAmount?: string | null;
  description?: string;
  icon?: string;
  tag?: string;
}

export interface RechargePackagesResponse {
  list: RechargePackageItem[];
}

// 充值方式项
export interface RechargeMethodItem {
  key: string;
  display: string;
  description?: string;
}

// 充值方式响应
export interface RechargeMethodsResponse {
  methods: RechargeMethodItem[];
}

// 充值汇总信息（简单结构，根据后端返回可扩展）
export interface RechargeSummaryResponse {
  totalRechargeAmount?: number;
  totalRechargeCount?: number;
  currentBalance?: number;
  formattedCurrentBalance?: string;
  lastRechargeTime?: string;
}

// 充值记录详情（复用 RechargeRecord 并补充可能字段）
export interface RechargeRecordDetail extends RechargeRecord {
  transactionId?: string;
  paymentInfo?: any;
}

// 取消充值订单响应数据类型
export interface CancelRechargeResponse {
  orderNo: string;
  status: number;
  statusDisplay: string;
  message: string;
}

// 支付记录数据类型
export interface PaymentRecord {
  id: number;
  paymentNo: string;
  paymentMethod: string;
  amount: string;
  status: string;
  transactionId: string;
  createdAt: string;
  updatedAt: string;
  isActive: number;
  isDeleted: number;
}

// 支付记录列表响应数据类型
export interface PaymentRecordsResponse {
  list: PaymentRecord[];
  total: number;
  page: number;
  pageSize: number;
}

// 支付记录查询参数
export interface PaymentRecordsParams {
  page?: number; // 页码，默认1
  pageSize?: number; // 每页数量，默认10
  search?: string; // 搜索：paymentNo/transactionId/orderNo
  ordering?: string; // 排序字段：createdAt,amount,status，支持前缀 - 表示倒序
  paymentMethod?: "wechat" | "balance" | "alipay" | "cash"; // 支付方式
  status?: "pending" | "success" | "failed" | "refunded"; // 支付状态
  orderNo?: string; // 订单号（模糊）
  amountMin?: number; // 最小支付金额
  amountMax?: number; // 最大支付金额
  paymentNo?: string; // 支付单号（模糊）
  transactionId?: string; // 第三方交易号（模糊）
}

export class AuthApi {
  /**
   * 微信小程序登录
   */
  static async wechatLogin(params: WechatLoginParams): Promise<ApiResponse<LoginResponse>> {
    return request.post<LoginResponse>("/miniprogram/app/auth/login/", params, {
      showLoading: true,
      showError: true,
    });
  }

  /**
   * 获取用户状态信息
   */
  static async getUserProfile(): Promise<ApiResponse<UserProfileResponse>> {
    return request.get<UserProfileResponse>("/miniprogram/app/user/profile/", undefined, {
      showLoading: false, // 首页进入不显示加载动画
      showError: false, // 不自动显示错误，由调用方处理
      useCache: false, // 状态查询不使用缓存
    });
  }

  /**
   * 退出登录
   */
  static async logout(refreshToken: string): Promise<ApiResponse<{}>> {
    return request.post<{}>(
      "/miniprogram/app/auth/logout/",
      { refreshToken },
      {
        showLoading: true,
        showError: true,
      }
    );
  }

  /**
   * 校验行政区划码格式
   * @param areaCode 6位行政区划码
   * @returns 是否有效
   */
  static validateAreaCode(areaCode?: string): boolean {
    if (!areaCode) return true; // 可选字段

    // 必须是6位数字
    if (!/^\d{6}$/.test(areaCode)) {
      return false;
    }

    // 不能以0开头
    if (areaCode.startsWith("0")) {
      return false;
    }

    return true;
  }

  /**
   * 更新用户资料
   */
  static async updateProfile(params: {
    nickname?: string; // 可选 - 昵称
    realName?: string; // 可选 - 真实姓名
    gender?: number; // 可选 - 性别：0-未知，1-男，2-女
    email?: string; // 可选 - 邮箱地址
    birthday?: string; // 可选 - 生日，格式：YYYY-MM-DD
    province?: string; // 可选 - 所在省份
    city?: string; // 可选 - 所在城市
    district?: string; // 可选 - 所在区县
    areaCode?: string; // 可选 - 6位行政区划码（例如：330106）
  }): Promise<ApiResponse<UserProfileResponse>> {
    return request.patch<UserProfileResponse>("/miniprogram/app/user/profile/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 绑定手机号
   */
  static async bindPhone(params: {
    sessionKey: string; // 必需 - 微信登录code（后端用此code换取真正的sessionKey）
    encryptedData: string; // 必需 - 微信手机号加密数据
    iv: string; // 必需 - 微信手机号加密初始向量
  }): Promise<ApiResponse<{}>> {
    return request.post<{}>("/miniprogram/app/user/bind-phone/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取用户充值记录
   */
  static async getRechargeHistory(params?: {
    page?: number; // 页码，默认1
    pageSize?: number; // 每页数量，默认20
  }): Promise<
    ApiResponse<{
      records: Array<{
        id: string;
        amount: number;
        bonus: number;
        status: string;
        createTime: string;
        payMethod: string;
        orderNo: string;
      }>;
      total: number;
      totalAmount: number;
      totalBonus: number;
    }>
  > {
    return request.get<any>("/miniprogram/app/user/profile/recharge-history/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取用户消费记录（旧接口，已废弃）
   * @deprecated 请使用 getPaymentRecords 替代
   */
  static async getConsumeHistory(params?: {
    page?: number; // 页码，默认1
    pageSize?: number; // 每页数量，默认20
  }): Promise<
    ApiResponse<{
      records: Array<{
        id: string;
        orderNo: string;
        amount: number;
        description: string;
        createTime: string;
        status: string;
        payMethod: string;
      }>;
      total: number;
      totalAmount: number;
    }>
  > {
    return request.get<any>("/miniprogram/app/user/profile/consume-history/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取用户支付记录列表
   */
  static async getPaymentRecords(
    params?: PaymentRecordsParams
  ): Promise<ApiResponse<PaymentRecordsResponse>> {
    return request.get<PaymentRecordsResponse>("/orders/app/payments/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 创建充值订单
   */
  static async createRecharge(params: {
    amount: number; // 充值金额（最小值1）
    rechargeMethod: "wechat_pay" | "alipay"; // 充值方式
    remark?: string; // 备注（可选）
  }): Promise<ApiResponse<CreateRechargeResponse>> {
    return request.post<CreateRechargeResponse>("/miniprogram/app/recharge/records/", params, {
      showLoading: true,
      showError: true,
    });
  }

  /**
   * 查询充值订单状态
   * GET /miniprogram/app/recharge/status/?orderNo=xxx
   */
  static async getRechargeStatus(params: { orderNo: string }): Promise<
    ApiResponse<{
      orderNo: string;
      // 状态：1=待处理，2=成功，3=失败，4=已取消，5=已退款
      status: number;
      transactionId?: string;
    }>
  > {
    return request.get("/miniprogram/app/recharge/status/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取充值档次列表
   * GET /miniprogram/app/recharge/packages/
   */
  static async getRechargePackages(): Promise<ApiResponse<RechargePackagesResponse>> {
    return request.get<RechargePackagesResponse>("/miniprogram/app/recharge/packages/", undefined, {
      showLoading: false,
      showError: true,
    });
  }

  /**
   * 获取充值方式列表
   * GET /miniprogram/app/recharge/methods/
   */
  static async getRechargeMethods(): Promise<ApiResponse<RechargeMethodsResponse>> {
    return request.get<RechargeMethodsResponse>("/miniprogram/app/recharge/methods/", undefined, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取充值汇总信息
   * GET /miniprogram/app/recharge/summary/
   */
  static async getRechargeSummary(params?: { days?: number }): Promise<ApiResponse<RechargeSummaryResponse>> {
    return request.get<RechargeSummaryResponse>("/miniprogram/app/recharge/summary/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取单条充值记录详情
   * GET /miniprogram/app/recharge/records/{id}/
   */
  static async getRechargeRecordDetail(id: number): Promise<ApiResponse<RechargeRecordDetail>> {
    return request.get<RechargeRecordDetail>(`/miniprogram/app/recharge/records/${id}/`, undefined, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 取消充值订单
   * 仅支持待处理订单取消。若订单已超过30分钟未支付，服务端会自动标记为失败
   */
  static async cancelRecharge(params: {
    orderNo: string; // 订单号
  }): Promise<ApiResponse<CancelRechargeResponse>> {
    return request.post<CancelRechargeResponse>("/miniprogram/app/recharge/cancel/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * 获取充值记录列表（新接口）
   */
  static async getRechargeRecords(params?: {
    days?: number; // 默认30
    status?: number; // 1待处理 2成功 3失败 4已取消 5已退款
    rechargeMethod?: "wechat_pay" | "alipay" | "bank_card" | "manual" | "gift" | "system";
    page?: number; // 页码，默认1
    pageSize?: number; // 每页数量，默认20
  }): Promise<ApiResponse<RechargeRecordsResponse>> {
    return request.get<RechargeRecordsResponse>("/miniprogram/app/recharge/records/", params, {
      showLoading: false,
      showError: false,
    });
  }

  /**
   * Mock充值成功（仅用于测试）
   * 调用服务端的确认接口模拟支付成功
   */
  static async mockRechargeSuccess(params: {
    orderNo: string; // 订单号
    transactionId?: string; // 可选，第三方交易号
  }): Promise<
    ApiResponse<{
      rechargeId: number;
      orderNo: string;
      amount: string;
      originalBalance: string;
      newBalance: string;
      processedAt: string;
    }>
  > {
    return request.post<{
      rechargeId: number;
      orderNo: string;
      amount: string;
      originalBalance: string;
      newBalance: string;
      processedAt: string;
    }>("/miniprogram/app/recharge/confirm/", params, {
      showLoading: false,
      showError: false,
    });
  }
}

export default AuthApi;
