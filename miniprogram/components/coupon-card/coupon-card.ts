import type { CouponTemplate, UserCoupon } from "../../services/api/coupons";

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 优惠券数据
    coupon: {
      type: Object,
      value: {}
    },
    // 卡片类型：template(模板卡片) | user(用户优惠券)
    type: {
      type: String,
      value: 'user'
    },
    // 是否显示操作按钮
    showAction: {
      type: Boolean,
      value: true
    },
    // 是否可选择（用于下单选择优惠券）
    selectable: {
      type: Boolean,
      value: false
    },
    // 是否选中
    selected: {
      type: Boolean,
      value: false
    },
    // 是否禁用
    disabled: {
      type: Boolean,
      value: false
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    // 优惠券类型映射
    typeMap: {
      1: '满减券',
      2: '折扣券',
      3: '新人券'
    },
    // 状态映射
    statusMap: {
      1: '可使用',
      2: '已使用',
      3: '已过期'
    },
    // 计算属性
    typeClass: '',
    statusClass: '',
    daysRemaining: 0,
    isExpiring: false,
    formattedExpireDate: '',
    formattedUsedDate: ''
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 兼容 iOS 的日期解析（iOS 不支持 'YYYY-MM-DD HH:mm:ss'）
     */
    parseDateSafe(dateInput: string | number | Date): Date | null {
      if (!dateInput) return null;

      // 已是 Date
      if (dateInput instanceof Date) {
        return isNaN(dateInput.getTime()) ? null : dateInput;
      }

      // 数字或数字字符串：按时间戳处理
      if (typeof dateInput === "number" || /^\d+$/.test(String(dateInput))) {
        const ts = typeof dateInput === "number" ? dateInput : parseInt(String(dateInput), 10);
        const fromTs = new Date(ts);
        return isNaN(fromTs.getTime()) ? null : fromTs;
      }

      // 字符串处理
      const raw = String(dateInput).trim();
      if (!raw) return null;

      // 原始尝试
      let date = new Date(raw);

      if (isNaN(date.getTime())) {
        // iOS 友好格式标准化
        let normalized = raw;

        // 如果是 "YYYY-MM-DD HH:mm:ss" 形式，替换日期分隔符为 /
        normalized = normalized.replace(
          /^(\d{4})-(\d{2})-(\d{2})(\s+|T)?/,
          (_m, y, m, d, sep) => {
            const connector = sep && sep.trim() ? " " : "";
            return `${y}/${m}/${d}${connector}`;
          }
        );

        // 如果还包含 T，则保留 T 以符合 "YYYY-MM-DDTHH:mm:ss"
        // 否则保持空格分隔，iOS 也支持 "YYYY/MM/DD HH:mm:ss"

        date = new Date(normalized);
      }

      return isNaN(date.getTime()) ? null : date;
    },

    /**
     * 格式化优惠券显示文案
     */
    formatDiscountText(coupon: UserCoupon | CouponTemplate): string {
      if (!coupon) return '';
      
      const { couponType, discountAmount, discountRate, minAmount } = coupon;
      
      // 辅助函数：安全转换为数字
      const toNumber = (value: number | string | undefined): number => {
        if (typeof value === 'number') return value;
        if (typeof value === 'string') return parseFloat(value) || 0;
        return 0;
      };
      
      // 辅助函数：安全转换为字符串
      const toString = (value: number | string | undefined): string => {
        if (value === undefined || value === null) return '';
        return String(value);
      };
      
      switch (couponType) {
        case 1: // 满减券
          return `满${toString(minAmount)}减${toString(discountAmount)}`;
        case 2: // 折扣券
          const discount = Math.floor(toNumber(discountRate) * 10);
          return `${discount}折券`;
        case 3: // 新人券
          return `新人专享${toString(discountAmount)}元`;
        default:
          return `优惠${toString(discountAmount)}元`;
      }
    },

    /**
     * 获取优惠券状态样式类
     */
    getStatusClass(coupon: UserCoupon): string {
      if (!coupon || (this.properties as any).type !== 'user') return '';
      
      switch (coupon.status) {
        case 1:
          return 'available';
        case 2:
          return 'used';
        case 3:
          return 'expired';
        default:
          return '';
      }
    },

    /**
     * 获取优惠券类型样式类
     */
    getTypeClass(coupon: UserCoupon | CouponTemplate): string {
      if (!coupon) return '';
      
      switch (coupon.couponType) {
        case 1:
          return 'full-reduction';
        case 2:
          return 'discount';
        case 3:
          return 'newbie';
        default:
          return 'default';
      }
    },

    /**
     * 计算剩余天数
     */
    calculateDaysRemaining(expireAt: string): number {
      const expireDate = this.parseDateSafe(expireAt);
      if (!expireDate) return 0;
      const now = new Date();
      const diffTime = expireDate.getTime() - now.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return Math.max(0, diffDays);
    },

    /**
     * 判断是否即将过期
     */
    isExpiringSoon(expireAt: string, days: number = 7): boolean {
      const remaining = this.calculateDaysRemaining(expireAt);
      return remaining <= days && remaining > 0;
    },

    /**
     * 格式化日期显示
     */
    formatDate(dateString: string): string {
      if (!dateString) return '';
      try {
        const date = this.parseDateSafe(dateString);
        if (!date) return dateString;
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      } catch (error) {
        console.error('日期格式化失败:', error);
        return dateString;
      }
    },

    /**
     * 点击卡片
     */
    onCardTap() {
      const coupon = (this as any).properties.coupon as CouponTemplate | UserCoupon | null;
      const selectable = (this as any).properties.selectable;
      const disabled = (this as any).properties.disabled;
      
      if (disabled) return;
      
      // 检查 coupon 是否存在
      if (!coupon) {
        console.warn('onCardTap: coupon is undefined');
        return;
      }
      
      if (selectable) {
        // 选择模式：触发选择事件
        this.triggerEvent('select', { coupon });
      } else {
        // 普通模式：触发点击事件
        this.triggerEvent('tap', { coupon });
      }
    },

    /**
     * 点击操作按钮
     */
    onActionTap() {
      const coupon = (this as any).properties.coupon as CouponTemplate | UserCoupon | null;
      const type = (this as any).properties.type;
      
      // 检查 coupon 是否存在
      if (!coupon) {
        console.warn('onActionTap: coupon is undefined');
        return;
      }
      
      if (type === 'template') {
        // 模板卡片：领取优惠券
        this.triggerEvent('receive', { coupon });
      } else {
        // 用户优惠券：查看详情
        this.triggerEvent('detail', { coupon });
      }
    },

    /**
     * 阻止事件冒泡
     */
    stopPropagation() {
      // 阻止事件冒泡到父元素
    }
  },

  /**
   * 组件生命周期
   */
  lifetimes: {
    attached() {
      // 组件被创建时
    },

    detached() {
      // 组件被销毁时
    }
  },

  /**
   * 组件所在页面的生命周期
   */
  pageLifetimes: {
    show() {
      // 页面显示时
    },

    hide() {
      // 页面隐藏时
    }
  },

  /**
   * 数据监听器
   */
  observers: {
    'coupon, type': function(coupon: any) {
      if (coupon) {
        const daysRemaining = coupon.expireAt ? this.calculateDaysRemaining(coupon.expireAt) : 0;
        const isExpiring = coupon.expireAt ? this.isExpiringSoon(coupon.expireAt) : false;
        const formattedExpireDate = coupon.expireAt ? this.formatDate(coupon.expireAt) : '';
        const formattedUsedDate = coupon.usedAt ? this.formatDate(coupon.usedAt) : '';
        
        this.setData({
          typeClass: this.getTypeClass(coupon),
          statusClass: this.getStatusClass(coupon),
          daysRemaining: daysRemaining,
          isExpiring: isExpiring,
          formattedExpireDate: formattedExpireDate,
          formattedUsedDate: formattedUsedDate
        });
      }
    }
  }
});
