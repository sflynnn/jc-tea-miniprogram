// pages/order-confirm/order-confirm.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { ordersApi } from "../../../../services/api/index";
import { productsApi } from "../../../../services/api/index";
import { AddressApi, type AddressInfo } from "../../../../services/api/address";
import type {
  MiniProgramOrderCreate,
  MiniProgramOrderItemCreate,
} from "../../../../services/api/orders";
import type { ProductSpecification } from "../../../../services/api/products";

interface OrderItem {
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
    selectedCouponId: undefined as number | undefined,
    selectedCouponName: "",
    // 费用计算
    subtotalAmount: 0, // 商品总额
    shippingFee: 0, // 运费
    discountAmount: 0, // 优惠金额
    totalAmount: 0, // 实付金额
    // 备注
    customerNotes: "",
    // 状态
    loading: false,
    submitting: false,
    // 临时存储的待处理商品信息
    _pendingProductId: 0,
    _pendingSpecificationId: 0,
    _pendingQuantity: 0,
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
   * 从购物车加载商品（待实现，需要获取购物车详情）
   */
  loadFromCart(_cartItemIds: string) {
    // TODO: 根据 cartItemIds 获取购物车商品详情
    // 暂时使用空数组
    wx.showToast({
      title: "功能开发中",
      icon: "none",
    });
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
        const spec = product.specifications.find((s: ProductSpecification) => s.id === specificationId);
        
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
   * 选择优惠券
   */
  onSelectCoupon() {
    // TODO: 跳转到优惠券选择页面，传入订单金额用于筛选可用优惠券
    wx.navigateTo({
      url: `/subpackages/coupon/pages/coupon-select/coupon-select?amount=${this.data.totalAmount}`,
      events: {
        // 接收优惠券选择结果
        onCouponSelect: (coupon: any) => {
          this.setData({
            selectedCouponId: coupon.id,
            selectedCouponName: coupon.name || coupon.templateName,
          });
          this.calculateAmount();
        },
      },
    });
  },

  /**
   * 输入备注
   */
  onNotesInput(e: any) {
    this.setData({ customerNotes: e.detail.value });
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
   * 计算订单金额
   */
  calculateAmount() {
    // 计算商品总额
    const subtotal = this.data.items.reduce((sum, item) => {
      return sum + (item.price || 0) * item.quantity;
    }, 0);

    // TODO: 根据优惠券计算优惠金额
    const discount = this.data.discountAmount;

    // TODO: 计算运费（根据地址或商品重量）

    // 计算实付金额
    const total = subtotal + this.data.shippingFee - discount;

    this.setData({
      subtotalAmount: subtotal,
      totalAmount: Math.max(0, total),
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

      // 构建订单创建请求
      const orderData: MiniProgramOrderCreate = {
        addressId: this.data.selectedAddress!.id,
        items: this.data.items.map(
          (item): MiniProgramOrderItemCreate => ({
            specificationId: item.specificationId,
            quantity: item.quantity,
          })
        ),
        customerNotes: this.data.customerNotes || undefined,
        shippingFee: this.data.shippingFee > 0 ? this.data.shippingFee : undefined,
        couponId: this.data.selectedCouponId,
      };

      const response = await ordersApi.createOrder(orderData);

      if (response.success && response.data) {
        wx.showToast({
          title: "订单创建成功",
          icon: "success",
        });

        // 跳转到支付页面
        setTimeout(() => {
          wx.redirectTo({
            url: `/subpackages/order/pages/payment/payment?orderNo=${response.data.orderNo}`,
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
});

