import type { CouponTemplate, UserCoupon } from "../../services/api/coupons";

Component({
  /**
   * 组件的属性列表
   */
  properties: {
    // 优惠券列表数据
    coupons: {
      type: Array,
      value: [],
    },
    // 列表类型：template(模板列表) | user(用户优惠券列表)
    type: {
      type: String,
      value: "user",
    },
    // 是否显示加载状态
    loading: {
      type: Boolean,
      value: false,
    },
    // 是否可选择（用于下单选择优惠券）
    selectable: {
      type: Boolean,
      value: false,
    },
    // 已选中的优惠券ID
    selectedId: {
      type: Number,
      value: 0,
    },
    // 空状态文案
    emptyText: {
      type: String,
      value: "暂无优惠券",
    },
    // 空状态图标（TDesign图标名称）
    emptyIcon: {
      type: String,
      value: "coupon",
    },
    // 是否显示操作按钮
    showAction: {
      type: Boolean,
      value: true,
    },
    // 空状态操作按钮文字
    emptyActionText: {
      type: String,
      value: "",
    },
    // 空状态描述文案
    emptyDescription: {
      type: String,
      value: "",
    },
  },

  /**
   * 组件的初始数据
   */
  data: {},

  /**
   * 组件的方法列表
   */
  methods: {
    /**
     * 处理优惠券卡片点击
     */
    onCouponTap(event: any) {
      const { coupon } = event.detail || {};
      if (!coupon) {
        console.warn("onCouponTap: coupon is undefined", event);
        return;
      }
      this.triggerEvent("couponTap", { coupon });
    },

    /**
     * 处理优惠券选择
     */
    onCouponSelect(event: any) {
      const { coupon } = event.detail || {};
      if (!coupon) {
        console.warn("onCouponSelect: coupon is undefined", event);
        return;
      }
      this.triggerEvent("couponSelect", { coupon });
    },

    /**
     * 处理优惠券领取
     */
    onCouponReceive(event: any) {
      const { coupon } = event.detail || {};
      if (!coupon) {
        console.warn("onCouponReceive: coupon is undefined", event);
        return;
      }
      this.triggerEvent("couponReceive", { coupon });
    },

    /**
     * 处理优惠券详情查看
     */
    onCouponDetail(event: any) {
      const { coupon } = event.detail || {};
      if (!coupon) {
        console.warn("onCouponDetail: coupon is undefined", event);
        return;
      }
      this.triggerEvent("couponDetail", { coupon });
    },

    /**
     * 判断优惠券是否可用
     */
    isCouponAvailable(coupon: UserCoupon): boolean {
      const type = (this as any).properties.type;
      if (type !== "user") return true;
      // 在"我的优惠券"页面中，只要status=1就显示为可用
      // isAvailable字段主要用于下单时判断是否满足订单条件，在列表页面不需要检查
      return coupon.status === 1;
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
      const type = (this as any).properties.type || "user";
      const emptyText = (this as any).properties.emptyText;
      const emptyIcon = (this as any).properties.emptyIcon;
      const emptyDescription = (this as any).properties.emptyDescription;

      // 确保所有值都是字符串类型，避免 null 或 undefined
      let safeText = "";
      if (emptyText != null && typeof emptyText === "string" && emptyText.trim()) {
        safeText = emptyText.trim();
      }

      let safeDescription = "";
      if (
        emptyDescription != null &&
        typeof emptyDescription === "string" &&
        emptyDescription.trim()
      ) {
        safeDescription = emptyDescription.trim();
      }

      let safeIcon = "coupon";
      if (emptyIcon != null && typeof emptyIcon === "string" && emptyIcon.trim()) {
        safeIcon = emptyIcon.trim();
      }

      const configs = {
        template: {
          text: safeText || "暂无可领取的优惠券",
          description: safeDescription || "更多优惠券即将上线，敬请期待",
          icon: safeIcon || "coupon",
        },
        user: {
          text: safeText || "您还没有优惠券",
          description: safeDescription || "快去优惠券中心领取吧",
          icon: safeIcon || "coupon",
        },
      };

      const result = configs[type as keyof typeof configs] || configs.user;

      // 最终确保返回的对象所有属性都是非空字符串，使用 String() 强制转换
      const finalText = result.text;
      const finalDescription = result.description;
      const finalIcon = result.icon;

      return {
        text: String(finalText != null ? finalText : ""),
        description: String(finalDescription != null ? finalDescription : ""),
        icon: String(finalIcon != null ? finalIcon : "coupon"),
      };
    },

    /**
     * 处理空状态操作按钮点击
     */
    onEmptyAction() {
      this.triggerEvent("emptyAction");
    },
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
    },
  },

  /**
   * 数据监听器
   */
  observers: {
    coupons: function (coupons: any[]) {
      // 当优惠券列表数据变化时的处理逻辑
      console.log("Coupons updated:", coupons.length);
    },
  },
});
