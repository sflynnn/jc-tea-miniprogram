import { observable, action } from "mobx-miniprogram";
import couponsApi, {
  type CouponTemplate,
  type UserCoupon,
  type CouponSummary,
  type MyCouponsParams,
  type AvailableCouponsParams,
} from "../services/api/coupons";

// 持久化存储的key
const COUPON_CACHE_KEY = "coupon_cache";

// 优惠券缓存类型
interface CouponCache {
  templates: CouponTemplate[];
  myCoupons: UserCoupon[];
  summary: CouponSummary | null;
  lastUpdateTime: number;
}

// 从本地存储加载缓存数据
function loadFromCache(): CouponCache {
  try {
    const cached = wx.getStorageSync(COUPON_CACHE_KEY);
    return (
      cached || {
        templates: [],
        myCoupons: [],
        summary: null,
        lastUpdateTime: 0,
      }
    );
  } catch (error) {
    console.warn("Failed to load coupon cache:", error);
    return {
      templates: [],
      myCoupons: [],
      summary: null,
      lastUpdateTime: 0,
    };
  }
}

// 保存缓存数据
function saveToCache(cache: CouponCache) {
  try {
    wx.setStorageSync(COUPON_CACHE_KEY, cache);
  } catch (error) {
    console.error("Failed to save coupon cache:", error);
  }
}

const initialCache = loadFromCache();

export const couponsStore = observable({
  // 可领取的优惠券模板列表
  templates: initialCache.templates as CouponTemplate[],

  // 我的优惠券列表
  myCoupons: initialCache.myCoupons as UserCoupon[],

  // 优惠券汇总统计
  summary: initialCache.summary as CouponSummary | null,

  // 当前选中的优惠券（用于下单时）
  selectedCoupon: null as UserCoupon | null,

  // 加载状态
  loading: {
    templates: false,
    myCoupons: false,
    summary: false,
    receiving: false,
    validating: false,
  },

  // 错误状态
  error: {
    templates: null as string | null,
    myCoupons: null as string | null,
    summary: null as string | null,
    receiving: null as string | null,
    validating: null as string | null,
  },

  // 缓存更新时间
  lastUpdateTime: initialCache.lastUpdateTime,

  /**
   * 设置加载状态
   */
  setLoading: action(function (key: keyof typeof couponsStore.loading, value: boolean) {
    couponsStore.loading[key] = value;
  }),

  /**
   * 设置错误状态
   */
  setError: action(function (key: keyof typeof couponsStore.error, value: string | null) {
    couponsStore.error[key] = value;
  }),

  /**
   * 获取可领取优惠券模板列表
   */
  fetchTemplates: action(async function (options?: { force?: boolean }) {
    couponsStore.setLoading("templates", true);
    couponsStore.setError("templates", null);

    try {
      const response = await couponsApi.getTemplates({
        skipCache: options?.force,
        useCache: options?.force ? false : undefined,
        skipDuplicateCheck: options?.force,
      });
      if (response.success) {
        // 兼容后端字段：canIssue -> canReceive
        couponsStore.templates = (response.data.templates || []).map((item) => ({
          ...item,
          canReceive: item.canReceive ?? item.canIssue ?? 0,
        }));
        couponsStore.updateCache();
      } else {
        couponsStore.setError("templates", response.message);
      }
    } catch (error: any) {
      console.error("Failed to fetch coupon templates:", error);
      couponsStore.setError("templates", error.message || "获取优惠券列表失败");
    } finally {
      couponsStore.setLoading("templates", false);
    }
  }),

  /**
   * 获取我的优惠券列表
   */
  fetchMyCoupons: action(async function (
    params?: MyCouponsParams,
    options?: { skipDuplicateCheck?: boolean; skipCache?: boolean }
  ) {
    couponsStore.setLoading("myCoupons", true);
    couponsStore.setError("myCoupons", null);

    try {
      const response = await couponsApi.getMyCoupons(params, options);
      if (response.success) {
        couponsStore.myCoupons = response.data.coupons;
        couponsStore.summary = response.data.summary;
        couponsStore.updateCache();
      } else {
        couponsStore.setError("myCoupons", response.message);
      }
    } catch (error: any) {
      couponsStore.setError("myCoupons", error.message || "获取我的优惠券失败");
    } finally {
      couponsStore.setLoading("myCoupons", false);
    }
  }),

  /**
   * 获取优惠券汇总统计
   */
  fetchSummary: action(async function (options?: {
    skipDuplicateCheck?: boolean;
    skipCache?: boolean;
  }) {
    couponsStore.setLoading("summary", true);
    couponsStore.setError("summary", null);

    try {
      const response = await couponsApi.getSummary(options);
      if (response.success) {
        couponsStore.summary = response.data;
        couponsStore.updateCache();
      } else {
        couponsStore.setError("summary", response.message);
      }
    } catch (error: any) {
      couponsStore.setError("summary", error.message || "获取优惠券统计失败");
    } finally {
      couponsStore.setLoading("summary", false);
    }
  }),

  /**
   * 领取优惠券
   */
  receiveCoupon: action(async function (templateId: number) {
    couponsStore.setLoading("receiving", true);
    couponsStore.setError("receiving", null);

    try {
      const response = await couponsApi.receiveCoupon(templateId);
      if (response.success) {
        // 添加到我的优惠券列表
        if (!couponsStore.myCoupons) {
          couponsStore.myCoupons = [];
        }
        couponsStore.myCoupons.unshift(response.data);
        // 更新模板的可领取标记
        const templates = couponsStore.templates || [];
        const template = templates.find((t) => t && t.id === templateId);
        if (template) {
          template.canReceive = 0;
        }
        couponsStore.updateCache();

        return response.data;
      } else {
        couponsStore.setError("receiving", response.message);
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error("Failed to receive coupon:", error);
      const errorMsg = error.message || "领取优惠券失败";
      couponsStore.setError("receiving", errorMsg);

      throw error;
    } finally {
      couponsStore.setLoading("receiving", false);
    }
  }),

  /**
   * 设置选中的优惠券
   */
  setSelectedCoupon: action(function (coupon: UserCoupon | null) {
    couponsStore.selectedCoupon = coupon;
  }),

  /**
   * 获取可用优惠券列表
   */
  getAvailableCoupons: action(async function (params: AvailableCouponsParams) {
    try {
      const response = await couponsApi.getAvailableCoupons(params);
      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error("Failed to get available coupons:", error);
      throw error;
    }
  }),

  /**
   * 验证优惠券可用性
   */
  validateCoupon: action(async function (couponId: number, params: any) {
    couponsStore.setLoading("validating", true);
    couponsStore.setError("validating", null);

    try {
      const response = await couponsApi.validateCoupon(couponId, params);
      if (response.success) {
        return response.data;
      } else {
        couponsStore.setError("validating", response.message);
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error("Failed to validate coupon:", error);
      couponsStore.setError("validating", error.message || "验证优惠券失败");
      throw error;
    } finally {
      couponsStore.setLoading("validating", false);
    }
  }),

  /**
   * 使用优惠券
   */
  useCoupon: action(async function (couponId: number, params: any) {
    try {
      const response = await couponsApi.useCoupon(couponId, params);
      if (response.success) {
        // 更新本地优惠券状态
        const myCoupons = couponsStore.myCoupons || [];
        const coupon = myCoupons.find((c) => c && c.id === couponId);
        if (coupon) {
          coupon.status = 2; // 已使用
          coupon.statusDisplay = "已使用";
          coupon.usedAt = new Date().toISOString();
          coupon.orderId = params.orderId;
          coupon.actualDiscountAmount = response.data.discountAmount;
          coupon.isAvailable = 0;
        }
        couponsStore.updateCache();
        return response.data;
      } else {
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error("Failed to use coupon:", error);
      throw error;
    }
  }),

  /**
   * 获取即将过期的优惠券
   */
  getExpiringSoon: action(async function (days: number = 7) {
    try {
      const response = await couponsApi.getExpiringSoon({ days });
      if (response.success) {
        return response.data;
      } else {
        throw new Error(response.message);
      }
    } catch (error: any) {
      console.error("Failed to get expiring soon coupons:", error);
      throw error;
    }
  }),

  /**
   * 根据状态筛选我的优惠券
   */
  getFilteredCoupons: function (status?: number) {
    const myCoupons = couponsStore.myCoupons || [];
    if (!status) {
      return myCoupons;
    }
    return myCoupons.filter((coupon) => coupon && coupon.status === status);
  },

  /**
   * 获取可用的优惠券数量
   */
  getAvailableCount: function () {
    const myCoupons = couponsStore.myCoupons || [];
    return myCoupons.filter((coupon) => coupon && coupon.status === 1).length;
  },

  /**
   * 获取即将过期的优惠券数量
   */
  getExpiringSoonCount: function (days: number = 7) {
    const now = Date.now();
    const myCoupons = couponsStore.myCoupons || [];
    return myCoupons.filter((coupon) => {
      if (!coupon || coupon.status !== 1) return false; // 只考虑可用的
      const expireTime = new Date(coupon.expireAt).getTime();
      const remainingDays = Math.ceil((expireTime - now) / (1000 * 60 * 60 * 24));
      return remainingDays <= days && remainingDays > 0;
    }).length;
  },

  /**
   * 更新缓存
   */
  updateCache: action(function () {
    const cache: CouponCache = {
      templates: couponsStore.templates,
      myCoupons: couponsStore.myCoupons,
      summary: couponsStore.summary,
      lastUpdateTime: Date.now(),
    };
    couponsStore.lastUpdateTime = cache.lastUpdateTime;
    saveToCache(cache);
  }),

  /**
   * 清除缓存
   */
  clearCache: action(function () {
    couponsStore.templates = [];
    couponsStore.myCoupons = [];
    couponsStore.summary = null;
    couponsStore.selectedCoupon = null;
    couponsStore.lastUpdateTime = 0;

    try {
      wx.removeStorageSync(COUPON_CACHE_KEY);
    } catch (error) {
      console.error("Failed to clear coupon cache:", error);
    }
  }),

  /**
   * 刷新所有数据
   */
  refreshAll: action(async function () {
    await Promise.all([
      couponsStore.fetchTemplates(),
      couponsStore.fetchMyCoupons(),
      couponsStore.fetchSummary(),
    ]);
  }),

  /**
   * 检查缓存是否过期（5分钟）
   */
  isCacheExpired: function (maxAge: number = 5 * 60 * 1000) {
    return Date.now() - couponsStore.lastUpdateTime > maxAge;
  },
});
