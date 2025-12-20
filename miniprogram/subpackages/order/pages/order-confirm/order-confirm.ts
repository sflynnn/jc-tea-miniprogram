// pages/order-confirm/order-confirm.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi, cartApi } from "../../../../services/api/index";
import { productsApi } from "../../../../services/api/index";
import { AddressApi, type AddressInfo } from "../../../../services/api/address";
import type {
  MiniProgramOrderCreate,
  MiniProgramOrderItemCreate,
} from "../../../../services/api/orders";
import type { ProductSpecification } from "../../../../services/api/products";
import { couponsStore } from "../../../../store/coupons";
import type { UserCoupon, ValidateCouponResponse } from "../../../../services/api/coupons";

interface OrderItem {
  productId?: number;
  specificationId: number;
  quantity: number;
  productName?: string;
  specName?: string;
  price?: number;
  image?: string;
}

Page({
  data: {
    // 订单商品项（从购物车或商品详情传入）
    items: [] as OrderItem[],
    // 收货地址
    selectedAddress: null as AddressInfo | null,
    defaultAddress: null as AddressInfo | null,
    // 优惠券
    selectedCouponId: null as number | null,
    selectedCouponName: "",
    selectedCoupon: null as UserCoupon | null,
    expectedDiscount: "0.00",
    availableCoupons: [] as UserCoupon[],
    bestCoupon: null as { couponId: number; maxDiscount: string } | null,
    couponPopupVisible: false,
    couponLoading: false,
    couponError: "",
    couponValidating: false,
    couponValidationResult: null as ValidateCouponResponse | null,
    // 费用计算
    subtotalAmount: 0, // 商品总额
    shippingFee: 0, // 运费
    discountAmount: 0, // 优惠金额
    totalAmount: 0, // 实付金额
    totalQuantity: 0, // 总件数
    // 备注
    customerNotes: "",
    // 状态
    loading: false,
    submitting: false,
    // 备注弹窗
    notesPopupVisible: false,
    // 临时存储的待处理商品信息
    _pendingProductId: 0,
    _pendingSpecificationId: 0,
    _pendingQuantity: 0,
    // 从购物车结算的购物车项ID列表
    _cartItemIds: [] as number[],
  },

  onLoad(options: any) {
    // 绑定 ui store
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/subpackages/order/pages/order-confirm/order-confirm");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.showToast({
        title: "请先登录",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    // 设置页面标题
    wx.setNavigationBarTitle({
      title: "确认订单",
    });

    // 解析传入的商品信息
    // 从购物车进入：cartItemIds=1,2,3
    // 从商品详情进入：productId=123&specificationId=456&quantity=2
    if (options.cartItemIds) {
      // TODO: 从购物车获取选中商品
      this.loadFromCart(options.cartItemIds);
    } else if (options.productId && options.specificationId && options.quantity) {
      // 从商品详情页进入，通过API获取商品信息
      const productId = parseInt(options.productId, 10);
      const specificationId = parseInt(options.specificationId, 10);
      const quantity = parseInt(options.quantity, 10);

      // 立即显示loading
      this.setData({ loading: true });
      uiStore.showLoading("加载商品信息...");

      // 保存参数，用于加载商品信息
      this.setData({
        _pendingProductId: productId,
        _pendingSpecificationId: specificationId,
        _pendingQuantity: quantity,
      });

      // 异步加载商品信息
      this.loadProductInfo(productId, specificationId, quantity);
    } else {
      wx.showToast({
        title: "缺少商品信息",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
      return;
    }

    // 加载默认地址
    this.loadDefaultAddress();
    // 注意：如果是从商品详情进入，calculateAmount 会在 loadProductInfo 完成后调用
    // 如果是从购物车进入，需要在这里调用
    if (!options.productId) {
      this.calculateAmount();
    }
  },

  /**
   * 从购物车加载商品
   * @param cartItemIdsStr 购物车项ID字符串，格式：1,2,3
   */
  async loadFromCart(cartItemIdsStr: string) {
    try {
      this.setData({ loading: true });
      uiStore.showLoading("加载购物车商品...");

      // 解析购物车项ID
      const cartItemIds = cartItemIdsStr
        .split(",")
        .map((id) => parseInt(id.trim(), 10))
        .filter((id) => !Number.isNaN(id) && id > 0);

      if (cartItemIds.length === 0) {
        throw new Error("购物车项ID无效");
      }

      // 保存购物车项ID，用于后续创建订单
      this.setData({ _cartItemIds: cartItemIds });

      // 获取购物车列表
      const response = await cartApi.getCartItems();

      if (!response.success || !response.data) {
        throw new Error(response.message || "获取购物车失败");
      }

      const { list } = response.data;

      // 过滤出选中的购物车项
      const selectedItems = list.filter((item) => cartItemIds.includes(item.id));

      if (selectedItems.length === 0) {
        throw new Error("未找到选中的购物车商品");
      }

      // 检查是否有失效的商品
      const invalidItems = selectedItems.filter((item) => item.status !== "normal");
      if (invalidItems.length > 0) {
        wx.showModal({
          title: "提示",
          content: `有 ${invalidItems.length} 件商品已失效，将自动移除`,
          showCancel: false,
        });
      }

      // 转换为订单商品项格式（只包含正常状态的商品）
      const orderItems: OrderItem[] = selectedItems
        .filter((item) => item.status === "normal")
        .map((item) => ({
          productId: item.product.id,
          specificationId: item.specificationId,
          quantity: item.quantity,
          productName: item.product.name,
          specName: item.specification.specName,
          price: item.specification.salePrice,
          image: item.product.primaryImage || "",
        }));

      if (orderItems.length === 0) {
        throw new Error("没有可结算的有效商品");
      }

      // 更新失效的购物车项ID列表（移除失效商品的ID）
      const validCartItemIds = selectedItems
        .filter((item) => item.status === "normal")
        .map((item) => item.id);
      this.setData({ _cartItemIds: validCartItemIds });

      this.setData({
        items: orderItems,
        loading: false,
      });

      uiStore.hideLoading();

      // 计算金额
      this.calculateAmount();
    } catch (error: any) {
      this.setData({ loading: false });
      uiStore.hideLoading();
      wx.showToast({
        title: error.message || "加载购物车商品失败",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  /**
   * 根据商品ID和规格ID加载商品信息
   */
  async loadProductInfo(productId: number, specificationId: number, quantity: number) {
    try {
      // loading状态已在onLoad中设置，这里不再重复设置

      // 获取商品详情
      const response = await productsApi.getProductDetail(productId);

      if (response.success && response.data) {
        const product = response.data;

        // 查找对应的规格
        const spec = product.specifications.find(
          (s: ProductSpecification) => s.id === specificationId
        );

        if (!spec) {
          throw new Error("规格不存在");
        }

        // 获取商品图片（优先使用图片列表的第一张，否则使用主图）
        const productImage =
          product.images && product.images.length > 0
            ? product.images[0].imageUrl
            : product.primaryImage || "";

        // 构建订单商品项
        const items: OrderItem[] = [
          {
            productId: product.id,
            specificationId: spec.id,
            quantity,
            productName: product.name,
            specName: spec.specName,
            price: spec.salePrice,
            image: productImage,
          },
        ];

        this.setData({
          items,
          loading: false,
        });

        // 隐藏loading
        uiStore.hideLoading();

        // 计算金额
        this.calculateAmount();
      } else {
        throw new Error(response.message || "获取商品信息失败");
      }
    } catch (error: any) {
      this.setData({ loading: false });
      uiStore.hideLoading();
      wx.showToast({
        title: error.message || "加载商品信息失败",
        icon: "none",
      });
      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    }
  },

  /**
   * 加载默认地址
   */
  async loadDefaultAddress() {
    try {
      const response = await AddressApi.getDefaultAddress();
      if (response.success && response.data) {
        this.setData({
          defaultAddress: response.data,
          selectedAddress: response.data,
        });
      }
    } catch (error) {
      // 静默处理，不显示错误
      console.error("加载默认地址失败:", error);
    }
  },

  /**
   * 选择收货地址
   */
  onSelectAddress() {
    wx.navigateTo({
      url: "/subpackages/address/pages/address-list/address-list?select=true",
      events: {
        // 接收地址选择结果
        onAddressSelect: (address: AddressInfo) => {
          this.setData({ selectedAddress: address });
        },
      },
    });
  },

  /**
   * 地址列表页面返回时设置选中地址
   *（address-list 通过 prevPage.onAddressSelected 回调）
   */
  onAddressSelected(address: AddressInfo) {
    this.setData({ selectedAddress: address });
    // 如后续需要根据地址计算运费，可在此补充逻辑
  },

  /**
   * 选择优惠券
   */
  onSelectCoupon() {
    this.openCouponPopup();
  },

  /**
   * 打开优惠券弹窗并加载列表
   */
  async openCouponPopup() {
    this.setData({ couponPopupVisible: true });
    await this.loadAvailableCoupons();
  },

  /**
   * 关闭优惠券弹窗
   */
  closeCouponPopup() {
    this.setData({ couponPopupVisible: false });
  },

  /**
   * 输入备注
   */
  onNotesInput(e: any) {
    this.setData({ customerNotes: e.detail.value });
  },

  /**
   * 打开备注弹窗
   */
  openNotesPopup() {
    this.setData({ notesPopupVisible: true });
  },

  /**
   * 关闭备注弹窗
   */
  closeNotesPopup() {
    this.setData({ notesPopupVisible: false });
  },

  /**
   * 确认备注
   */
  onNotesConfirm() {
    this.closeNotesPopup();
  },

  /**
   * 图片加载失败处理
   */
  onImageError(e: any) {
    const index = e.currentTarget.dataset.index;
    // 将图片设置为空，显示占位符
    const items = [...this.data.items];
    if (items[index]) {
      items[index].image = "";
      this.setData({ items });
    }
  },

  /**
   * 修改单个商品数量
   */
  async onItemQuantityChange(e: any) {
    const index = e.currentTarget.dataset.index;
    const value = Number(e.detail.value || e.detail);

    if (Number.isNaN(value) || value <= 0) return;

    const items = [...this.data.items];
    if (!items[index]) return;

    items[index].quantity = value;
    this.setData({ items });

    // 如果是从购物车进入且修改了数量，需要清空 cartItemIds，改用 items 方式
    // 因为修改数量后，购物车项的数量已经改变，不能再使用 cartItemIds
    if (this.data._cartItemIds && this.data._cartItemIds.length > 0) {
      this.setData({ _cartItemIds: [] });
    }

    // 重新计算金额
    this.calculateAmount();

    // 如已选择优惠券，静默重新验证优惠券
    if (this.data.selectedCouponId && this.data.selectedCoupon) {
      try {
        await this.validateCoupon(this.data.selectedCoupon, { silent: true });
      } catch (_e) {
        // 静默处理
      }
    }
  },

  /**
   * 计算订单金额
   */
  calculateAmount() {
    // 计算商品总额
    const subtotal = this.data.items.reduce((sum, item) => {
      return sum + (item.price || 0) * item.quantity;
    }, 0);

    // 计算总件数
    const totalQuantity = this.data.items.reduce((sum, item) => {
      return sum + item.quantity;
    }, 0);

    const discount = this.data.discountAmount || 0;

    // TODO: 计算运费（根据地址或商品重量）

    // 计算实付金额
    const total = subtotal + this.data.shippingFee - discount;

    this.setData({
      subtotalAmount: subtotal,
      totalAmount: Math.max(0, total),
      totalQuantity,
    });
  },

  /**
   * 提交订单
   */
  async onSubmitOrder() {
    // 校验
    if (!this.data.selectedAddress) {
      wx.showToast({
        title: "请选择收货地址",
        icon: "none",
      });
      return;
    }

    if (this.data.items.length === 0) {
      wx.showToast({
        title: "订单商品不能为空",
        icon: "none",
      });
      return;
    }

    if (this.data.submitting) {
      return;
    }

    try {
      this.setData({ submitting: true });

      // 下单前如果选择了优惠券，静默再验证一次
      if (this.data.selectedCouponId) {
        const coupon =
          this.data.availableCoupons.find((c) => c && c.id === this.data.selectedCouponId) ||
          this.data.selectedCoupon;
        if (coupon) {
          const validation = await this.validateCoupon(coupon, { silent: true });
          if (validation && validation.canUse === 0) {
            this.setData({ submitting: false });
            wx.showToast({
              title: "当前优惠券不可用",
              icon: "none",
            });
            return;
          }
        }
      }

      // 构建订单创建请求
      // 如果是从购物车结算，使用 cartItemIds；否则使用 items
      const orderData: MiniProgramOrderCreate = {
        addressId: this.data.selectedAddress!.id,
        customerNotes: this.data.customerNotes || undefined,
        shippingFee: this.data.shippingFee > 0 ? this.data.shippingFee : undefined,
        couponId: this.data.selectedCouponId ?? undefined,
      };

      // 根据来源决定使用 cartItemIds 还是 items
      if (this.data._cartItemIds && this.data._cartItemIds.length > 0) {
        // 从购物车结算：使用 cartItemIds
        orderData.cartItemIds = this.data._cartItemIds;
      } else {
        // 从商品详情页结算：使用 items
        orderData.items = this.data.items.map(
          (item): MiniProgramOrderItemCreate => ({
            specificationId: item.specificationId,
            quantity: item.quantity,
          })
        );
      }

      const response = await ordersApi.createOrder(orderData);

      if (response.success && response.data) {
        wx.showToast({
          title: "订单创建成功",
          icon: "success",
        });

        // 使用订单接口返回的金额计算实际支付金额：subtotalAmount - discountAmount + shippingFee
        const subtotalFromApi = Number(response.data.subtotalAmount || 0);
        const discountFromApi = Number(response.data.discountAmount || 0);
        const shippingFeeFromApi = Number(response.data.shippingFee || 0);
        const payAmountFromApi = Math.max(
          0,
          subtotalFromApi - discountFromApi + shippingFeeFromApi
        );

        // 如果是从购物车结算，订单创建成功后购物车项会被后端自动删除
        // 这里可以清空购物车项ID列表
        if (this.data._cartItemIds && this.data._cartItemIds.length > 0) {
          this.setData({ _cartItemIds: [] });
        }

        // 跳转到支付页面，并将计算后的金额和超时时间传给支付页
        setTimeout(() => {
          wx.redirectTo({
            url: `/subpackages/order/pages/payment/payment?orderNo=${response.data.orderNo}&amount=${payAmountFromApi}&orderId=${response.data.id}&timeoutAt=${
              response.data.timeoutAt || ""
            }`,
          });
        }, 1500);
      } else {
        wx.showToast({
          title: response.message || "创建订单失败",
          icon: "none",
        });
        this.setData({ submitting: false });
      }
    } catch (error: any) {
      wx.showToast({
        title: error.message || "创建订单失败",
        icon: "none",
      });
      this.setData({ submitting: false });
    }
  },

  /**
   * 加载可用优惠券列表
   */
  async loadAvailableCoupons() {
    const orderAmount = this.getOrderAmountForCoupon();
    const productIds = this.getProductIdsForCoupon();

    if (orderAmount <= 0) {
      this.setData({ couponError: "订单金额无效" });
      return;
    }

    this.setData({ couponLoading: true, couponError: "" });

    try {
      const result = await couponsStore.getAvailableCoupons({
        orderAmount,
        productIds: productIds.length > 0 ? productIds : undefined,
      });

      const nextSelectedId =
        this.data.selectedCouponId ??
        (result.bestCoupon && result.bestCoupon.couponId ? result.bestCoupon.couponId : null);

      this.setData({
        availableCoupons: result.availableCoupons,
        bestCoupon: result.bestCoupon || null,
        selectedCouponId: nextSelectedId ?? null,
      });

      if (nextSelectedId) {
        const matched = result.availableCoupons.find((c) => c && c.id === nextSelectedId);
        if (matched) {
          this.setData({
            selectedCouponName: matched.templateName,
          });
          await this.validateCoupon(matched, { silent: true });
        }
      } else {
        this.resetCouponSelection();
      }
    } catch (error: any) {
      this.setData({ couponError: error.message || "加载可用优惠券失败" });
    } finally {
      this.setData({ couponLoading: false });
    }
  },

  /**
   * 优惠券选择（列表组件触发）
   */
  async onPopupCouponSelect(event: any) {
    const { coupon } = event.detail as { coupon: UserCoupon | null };

    if (!coupon) {
      this.resetCouponSelection();
      return;
    }

    this.setData({
      selectedCouponId: coupon.id,
      selectedCouponName: coupon.templateName,
    });

    await this.validateCoupon(coupon);
  },

  /**
   * 不使用优惠券
   */
  onSelectNoCoupon() {
    this.resetCouponSelection();
  },

  /**
   * 确认优惠券选择
   */
  onCouponConfirm() {
    if (this.data.selectedCouponId && this.data.couponValidationResult?.canUse === 0) {
      wx.showToast({
        title: "当前优惠券不可用",
        icon: "none",
      });
      return;
    }
    this.closeCouponPopup();
  },

  /**
   * 验证优惠券可用性
   */
  async validateCoupon(coupon: UserCoupon, options?: { silent?: boolean }) {
    const orderAmount = this.getOrderAmountForCoupon();
    const productIds = this.getProductIdsForCoupon();

    this.setData({ couponValidating: true });

    try {
      const result = await couponsStore.validateCoupon(coupon.id, {
        orderAmount,
        productIds: productIds.length > 0 ? productIds : undefined,
      });

      this.setData({
        couponValidationResult: result,
        selectedCoupon: coupon,
      });

      if (result.canUse === 1) {
        const discount = parseFloat(result.expectedDiscount || "0") || 0;
        this.setData({
          discountAmount: discount,
          expectedDiscount: result.expectedDiscount || "0.00",
        });
        this.calculateAmount();
      } else {
        this.setData({ discountAmount: 0 });
        this.calculateAmount();
        if (!options?.silent) {
          wx.showToast({
            title: "该优惠券不可用",
            icon: "none",
          });
        }
      }

      return result;
    } catch (error: any) {
      this.resetCouponSelection();
      if (!options?.silent) {
        wx.showToast({
          title: error.message || "优惠券验证失败",
          icon: "none",
        });
      }
      throw error;
    } finally {
      this.setData({ couponValidating: false });
    }
  },

  /**
   * 清空优惠券选择
   */
  resetCouponSelection() {
    this.setData({
      selectedCouponId: null,
      selectedCouponName: "",
      selectedCoupon: null,
      couponValidationResult: null,
      discountAmount: 0,
      expectedDiscount: "0.00",
    });
    this.calculateAmount();
  },

  /**
   * 计算下单用的金额（不含优惠）
   */
  getOrderAmountForCoupon() {
    return (
      this.data.items.reduce((sum, item) => {
        return sum + (item.price || 0) * item.quantity;
      }, 0) + (this.data.shippingFee || 0)
    );
  },

  /**
   * 获取商品ID列表（用于优惠券接口）
   */
  getProductIdsForCoupon() {
    return this.data.items
      .map((item) => item.productId)
      .filter((id): id is number => typeof id === "number");
  },
});
