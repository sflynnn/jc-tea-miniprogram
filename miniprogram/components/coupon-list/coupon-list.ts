import type { CouponTemplate, UserCoupon } from "../../services/api/coupons";

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 优惠券列表数据
    coupons: {
      type: Array,
      value: []
    },
    // 列表类型：template(模板列表) | user(用户优惠券列表)
    type: {
      type: String,
      value: 'user'
    },
    // 是否显示加载状态
    loading: {
      type: Boolean,
      value: false
    },
    // 是否可选择（用于下单选择优惠券）
    selectable: {
      type: Boolean,
      value: false
    },
    // 已选中的优惠券ID
    selectedId: {
      type: Number,
      value: 0
    },
    // 空状态文案
    emptyText: {
      type: String,
      value: '暂无优惠券'
    },
    // 空状态图片
    emptyImage: {
      type: String,
      value: '/assets/images/empty-coupon.png'
    },
    // 是否显示操作按钮
    showAction: {
      type: Boolean,
      value: true
    },
    // 空状态操作按钮文字
    emptyActionText: {
      type: String,
      value: ''
    }
  },

  /**
   * 组件的初始数据
   */
  data: {
    
  },

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 处理优惠券卡片点击
     */
    onCouponTap(event: any) {
      const { coupon } = event.detail;
      this.triggerEvent('couponTap', { coupon });
    },

    /**
     * 处理优惠券选择
     */
    onCouponSelect(event: any) {
      const { coupon } = event.detail;
      this.triggerEvent('couponSelect', { coupon });
    },

    /**
     * 处理优惠券领取
     */
    onCouponReceive(event: any) {
      const { coupon } = event.detail;
      this.triggerEvent('couponReceive', { coupon });
    },

    /**
     * 处理优惠券详情查看
     */
    onCouponDetail(event: any) {
      const { coupon } = event.detail;
      this.triggerEvent('couponDetail', { coupon });
    },

    /**
     * 判断优惠券是否可用
     */
    isCouponAvailable(coupon: UserCoupon): boolean {
      const type = (this as any).properties.type;
      if (type !== 'user') return true;
      return coupon.status === 1 && coupon.isAvailable === 1;
    },

    /**
     * 判断优惠券是否选中
     */
    isCouponSelected(coupon: UserCoupon | CouponTemplate): boolean {
      const selectable = (this as any).properties.selectable;
      const selectedId = (this as any).properties.selectedId;
      return selectable && selectedId === coupon.id;
    },

    /**
     * 获取空状态配置
     */
    getEmptyConfig() {
      const type = (this as any).properties.type;
      const emptyText = (this as any).properties.emptyText;
      
      const configs = {
        template: {
          text: emptyText || '暂无可领取的优惠券',
          description: '更多优惠券即将上线，敬请期待'
        },
        user: {
          text: emptyText || '您还没有优惠券',
          description: '快去优惠券中心领取吧'
        }
      };

      return configs[type as keyof typeof configs] || configs.user;
    },

    /**
     * 处理空状态操作按钮点击
     */
    onEmptyAction() {
      this.triggerEvent('emptyAction');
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
   * 数据监听器
   */
  observers: {
    'coupons': function(coupons: any[]) {
      // 当优惠券列表数据变化时的处理逻辑
      console.log('Coupons updated:', coupons.length);
    }
  }
});
