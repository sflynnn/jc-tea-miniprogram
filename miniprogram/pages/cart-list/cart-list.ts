// pages/cart-list/cart-list.ts
import { updateTabBarSelected } from "../../utils/tabbar";
import { cartApi } from "../../services/api/index";
import type { CartItemDetail } from "../../services/api/cart";
import { AuthApi } from "../../services/api/auth";
import { userStore, uiStore } from "../../store/index";
import { couponsStore } from "../../store/coupons";
import { productsApi, type Product } from "../../services/api/products";

interface CartItem {
  id: number;
  specificationId: number;
  productId: number;
  name: string;
  primaryImage: string;
  specName: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  maxQuantity: number;
  checked: boolean;
  invalid: boolean;
  status: "normal" | "out_of_stock" | "off_shelf" | "spec_inactive";
}

interface CartStoreGroup {
  storeId: number | string;
  storeName: string;
  checked: boolean;
  items: CartItem[];
}

Page({
  data: {
    cartGroups: [] as CartStoreGroup[],
    allChecked: false,
    editMode: false,
    totalPrice: "0.00",
    selectedCount: 0,
    invalidCount: 0,
    isLoading: false,
    isSubmitting: false,
    toastConfig: {
      visible: false,
      message: "",
      type: "success" as "success" | "error" | "warning" | "info",
    },
    // 登录引导弹窗
    showLoginModal: false,
    // 登录成功后需要执行的回调函数
    pendingActionAfterLogin: null as (() => void) | null,
    // 推荐商品（使用完整的Product类型）
    recommendedProducts: [] as Product[],
  },

  // 防抖定时器映射：key 为 cartItemId，value 为定时器ID
  quantityDebounceTimers: {} as Record<number, NodeJS.Timeout>,

  onLoad() {
    this.loadCartData();
  },

  onShow() {
    // 页面显示时同步TabBar状态
    updateTabBarSelected(this, "/pages/cart-list/cart-list");
    // 每次显示时刷新购物车数据
    this.loadCartData();
  },

  onUnload() {
    // 清理所有防抖定时器
    Object.values(this.quantityDebounceTimers).forEach((timer) => {
      clearTimeout(timer);
    });
    this.quantityDebounceTimers = {};
  },

  /**
   * 加载购物车数据
   */
  async loadCartData() {
    this.setData({ isLoading: true });

    try {
      const response = await cartApi.getCartItems();

      if (response.code === "0000" && response.data) {
        const { list, invalidCount } = response.data;

        // 如果后端购物车为空，直接走空状态逻辑
        if (!list || list.length === 0) {
          this.setData(
            {
              cartGroups: [],
              invalidCount: 0,
              totalPrice: "0.00",
              selectedCount: 0,
              allChecked: false,
              isLoading: false,
            },
            () => {
              this.recalculateSummary();
              // 加载推荐商品
              this.loadRecommendedProducts();
            }
          );
          return;
        }

        // 将接口返回的数据转换为页面需要的格式
        // 由于接口没有店铺信息，将所有商品归到一个默认店铺
        const cartItems: CartItem[] = list.map((item: CartItemDetail) => {
          const invalid = item.status !== "normal";
          return {
            id: item.id,
            specificationId: item.specificationId,
            productId: item.product.id,
            name: item.product.name,
            primaryImage: item.product.primaryImage || "/assets/images/default-product.png",
            specName: item.specification.specName,
            price: item.specification.salePrice,
            originalPrice:
              item.specification.marketPrice > item.specification.salePrice
                ? item.specification.marketPrice
                : undefined,
            quantity: item.quantity,
            maxQuantity: Math.min(item.specification.availableStock, 99),
            checked: !invalid, // 默认选中正常商品
            invalid,
            status: item.status,
          };
        });

        // 构建店铺分组（目前只有一个默认店铺）
        const cartGroups: CartStoreGroup[] = [
          {
            storeId: 1,
            storeName: "敬昌号官方旗舰店",
            checked: cartItems.every((item) => item.invalid || item.checked),
            items: cartItems,
          },
        ];

        this.setData(
          {
            cartGroups,
            invalidCount,
            isLoading: false,
            recommendedProducts: [], // 有商品时清空推荐商品
          },
          () => {
            this.recalculateSummary();
          }
        );
      } else {
        throw new Error(response.message || "获取购物车失败");
      }
    } catch (error: any) {
      this.setData({ isLoading: false });
      this.showToast(error.message || "加载购物车失败", "error");

      // 失败时显示空状态
      this.setData({
        cartGroups: [],
        invalidCount: 0,
      });
      
      // 加载推荐商品
      this.loadRecommendedProducts();
    }
  },

  /**
   * 加载推荐商品（参考商品详情页的实现）
   */
  async loadRecommendedProducts() {
    try {
      const response = await productsApi.getFeaturedProducts(2); // 只加载2个推荐商品
      
      if (response.success && response.data) {
        // 直接使用完整的Product对象，与商品详情页保持一致
        this.setData({
          recommendedProducts: response.data,
        });
      }
    } catch (error: any) {
      // 静默处理错误，不影响主流程
      console.error("加载推荐商品失败:", error);
    }
  },

  toggleEditMode() {
    this.setData({
      editMode: !this.data.editMode,
    });
  },

  onToggleStore(e: any) {
    const storeId = e.currentTarget.dataset.storeId;
    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        const nextChecked = !group.checked;
        return {
          ...group,
          checked: nextChecked,
          items: group.items.map((item) => ({
            ...item,
            checked: item.invalid ? item.checked : nextChecked,
          })),
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary()
    );
  },

  onToggleItem(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        const items = group.items.map((item) => {
          if (item.id === id && !item.invalid) {
            return {
              ...item,
              checked: !item.checked,
            };
          }
          return item;
        });
        const allChecked = items.every((item) => item.invalid || item.checked);
        return {
          ...group,
          items,
          checked: allChecked,
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary()
    );
  },

  onToggleAll() {
    const nextAllChecked = !this.data.allChecked;
    const cartGroups = this.data.cartGroups.map((group) => ({
      ...group,
      checked: nextAllChecked,
      items: group.items.map((item) => ({
        ...item,
        checked: item.invalid ? item.checked : nextAllChecked,
      })),
    }));

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary()
    );
  },

  onQuantityChange(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const { value } = e.detail;
    const cartItemId = parseInt(id);

    // 验证数量范围
    if (value < 0 || value > 99) {
      this.showToast("数量必须在0-99之间", "warning");
      return;
    }

    // 立即更新UI（乐观更新）
    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        return {
          ...group,
          items: group.items.map((item) => {
            if (item.id === cartItemId) {
              return {
                ...item,
                quantity: value,
              };
            }
            return item;
          }),
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary()
    );

    // 如果数量为0，立即删除（不防抖）
    if (value === 0) {
      this.updateCartItemQuantity(cartItemId, 0);
      return;
    }

    // 防抖处理：清除之前的定时器
    if (this.quantityDebounceTimers[cartItemId]) {
      clearTimeout(this.quantityDebounceTimers[cartItemId]);
    }

    // 设置新的定时器，500ms后调用API
    this.quantityDebounceTimers[cartItemId] = setTimeout(() => {
      this.updateCartItemQuantity(cartItemId, value);
      // 清除定时器记录
      delete this.quantityDebounceTimers[cartItemId];
    }, 500);
  },

  /**
   * 更新购物车商品数量（调用API）
   */
  async updateCartItemQuantity(cartItemId: number, quantity: number) {
    try {
      const response = await cartApi.updateCartItem(cartItemId, { quantity });

      if (response.code === "0000" && response.data) {
        // 更新成功，同步服务器返回的数据
        const updatedItem = response.data;
        const cartGroups = this.data.cartGroups.map((group) => {
          return {
            ...group,
            items: group.items.map((item) => {
              if (item.id === cartItemId) {
                // 更新为服务器返回的数据
                return {
                  ...item,
                  quantity: updatedItem.quantity,
                  price: updatedItem.specification.salePrice,
                  originalPrice:
                    updatedItem.specification.marketPrice > updatedItem.specification.salePrice
                      ? updatedItem.specification.marketPrice
                      : undefined,
                  maxQuantity: Math.min(updatedItem.specification.availableStock, 99),
                  invalid: updatedItem.status !== "normal",
                  status: updatedItem.status,
                };
              }
              return item;
            }),
          };
        });

        this.setData(
          {
            cartGroups,
          },
          () => {
            this.recalculateSummary();
            // 如果数量为0，商品已被删除，刷新购物车列表
            if (quantity === 0) {
              this.loadCartData();
            }
          }
        );
      } else {
        // 更新失败，回滚UI并显示错误
        this.showToast(response.message || "更新失败", "error");
        // 重新加载购物车数据以恢复正确状态
        this.loadCartData();
      }
    } catch (error: any) {
      // 更新失败，回滚UI并显示错误
      this.showToast(error.message || "更新失败，请重试", "error");
      // 重新加载购物车数据以恢复正确状态
      this.loadCartData();
    }
  },

  async onDeleteItem(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const cartItemId = parseInt(id);

    // 确认删除
    wx.showModal({
      title: "确认删除",
      content: "确定要删除这个商品吗？",
      success: async (res) => {
        if (res.confirm) {
          try {
            const response = await cartApi.deleteCartItem(cartItemId);

            if (response.code === "0000") {
              // 删除成功，更新UI
              const cartGroups = this.data.cartGroups
                .map((group) => {
                  if (group.storeId === storeId) {
                    const items = group.items.filter((item) => item.id !== cartItemId);
                    return {
                      ...group,
                      items,
                    };
                  }
                  return group;
                })
                .filter((group) => group.items.length > 0);

              this.setData(
                {
                  cartGroups,
                },
                () => {
                  this.recalculateSummary();
                  this.showToast("已删除商品", "success");
                  // 如果购物车为空，加载推荐商品
                  if (cartGroups.length === 0) {
                    this.loadRecommendedProducts();
                  }
                }
              );
            } else {
              // 删除失败
              this.showToast(response.message || "删除失败", "error");
              // 重新加载购物车数据
              this.loadCartData();
            }
          } catch (error: any) {
            this.showToast(error.message || "删除失败，请重试", "error");
            // 重新加载购物车数据
            this.loadCartData();
          }
        }
      },
    });
  },

  async onDeleteSelected() {
    // 收集所有选中的商品ID
    const selectedItemIds: number[] = [];
    this.data.cartGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.checked && !item.invalid) {
          selectedItemIds.push(item.id);
        }
      });
    });

    if (selectedItemIds.length === 0) {
      this.showToast("请选择要删除的商品", "warning");
      return;
    }

    // 确认删除
    wx.showModal({
      title: "确认删除",
      content: `确定要删除选中的 ${selectedItemIds.length} 件商品吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            // 批量删除：并发调用删除接口
            const deletePromises = selectedItemIds.map((id) => cartApi.deleteCartItem(id));
            const results = await Promise.allSettled(deletePromises);

            // 统计成功和失败的数量
            let successCount = 0;
            let failCount = 0;

            results.forEach((result) => {
              if (result.status === "fulfilled" && result.value.code === "0000") {
                successCount++;
              } else {
                failCount++;
              }
            });

            // 重新加载购物车数据
            await this.loadCartData();

            // 显示结果提示
            if (failCount === 0) {
              this.showToast(`已删除 ${successCount} 件商品`, "success");
            } else {
              this.showToast(`成功删除 ${successCount} 件，${failCount} 件失败`, "warning");
            }
          } catch (error: any) {
            this.showToast("删除失败，请重试", "error");
            // 重新加载购物车数据
            this.loadCartData();
          }
        }
      },
    });
  },

  async onClearInvalid() {
    // 收集所有失效商品的ID
    const invalidItemIds: number[] = [];
    this.data.cartGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.invalid) {
          invalidItemIds.push(item.id);
        }
      });
    });

    if (invalidItemIds.length === 0) {
      this.showToast("没有失效商品", "info");
      return;
    }

    // 确认删除
    wx.showModal({
      title: "确认清空",
      content: `确定要清空 ${invalidItemIds.length} 件失效商品吗？`,
      success: async (res) => {
        if (res.confirm) {
          try {
            // 批量删除：并发调用删除接口
            const deletePromises = invalidItemIds.map((id) => cartApi.deleteCartItem(id));
            const results = await Promise.allSettled(deletePromises);

            // 统计成功和失败的数量
            let successCount = 0;
            let failCount = 0;

            results.forEach((result) => {
              if (result.status === "fulfilled" && result.value.code === "0000") {
                successCount++;
              } else {
                failCount++;
              }
            });

            // 重新加载购物车数据
            await this.loadCartData();

            // 显示结果提示
            if (failCount === 0) {
              this.showToast(`已清空 ${successCount} 件失效商品`, "success");
            } else {
              this.showToast(`成功删除 ${successCount} 件，${failCount} 件失败`, "warning");
            }
          } catch (error: any) {
            this.showToast("清空失败，请重试", "error");
            // 重新加载购物车数据
            this.loadCartData();
          }
        }
      },
    });
  },

  /**
   * 清空购物车
   */
  async onClearCart() {
    // 检查购物车是否为空
    const totalItems = this.data.cartGroups.reduce((sum, group) => sum + group.items.length, 0);
    if (totalItems === 0) {
      this.showToast("购物车已经是空的", "info");
      return;
    }

    // 确认清空
    wx.showModal({
      title: "确认清空",
      content: `确定要清空购物车中的所有商品吗？共 ${totalItems} 件商品`,
      success: async (res) => {
        if (res.confirm) {
          try {
            const response = await cartApi.clearCart();

            if (response.code === "0000") {
              // 清空成功，更新UI
              this.setData(
                {
                  cartGroups: [],
                  totalPrice: "0.00",
                  selectedCount: 0,
                  invalidCount: 0,
                  allChecked: false,
                },
                () => {
                  this.showToast("购物车已清空", "success");
                  // 加载推荐商品
                  this.loadRecommendedProducts();
                }
              );
            } else {
              // 清空失败
              this.showToast(response.message || "清空失败", "error");
              // 重新加载购物车数据
              this.loadCartData();
            }
          } catch (error: any) {
            this.showToast(error.message || "清空失败，请重试", "error");
            // 重新加载购物车数据
            this.loadCartData();
          }
        }
      },
    });
  },

  onCheckout() {
    if (this.data.selectedCount === 0) {
      this.showToast("请选择要结算的商品", "warning");
      return;
    }

    if (this.data.isSubmitting) {
      return;
    }

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      // 显示登录引导，登录成功后执行结算
      this.showLoginGuide(() => {
        this.onCheckout();
      });
      return;
    }

    // 收集选中的购物车项ID（只收集正常状态的商品）
    const selectedCartItemIds: number[] = [];
    this.data.cartGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.checked && !item.invalid && item.status === "normal") {
          selectedCartItemIds.push(item.id);
        }
      });
    });

    if (selectedCartItemIds.length === 0) {
      this.showToast("请选择有效的商品进行结算", "warning");
      return;
    }

    // 跳转到订单确认页面，传递购物车项ID
    wx.navigateTo({
      url: `/subpackages/order/pages/order-confirm/order-confirm?cartItemIds=${selectedCartItemIds.join(",")}`,
    });
  },

  goToProducts() {
    wx.switchTab({
      url: "/pages/products-list/products-list",
    });
  },

  /**
   * 点击商品跳转到商品详情页
   */
  onProductTap(e: any) {
    const productId = e.currentTarget.dataset.productId;
    if (!productId) {
      return;
    }

    wx.navigateTo({
      url: `/subpackages/product/pages/product-detail/product-detail?id=${productId}`,
    });
  },

  recalculateSummary() {
    const { cartGroups, invalidCount: dataInvalidCount } = this.data;
    let totalPrice = 0;
    let selectedCount = 0;

    cartGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (!item.invalid && item.checked) {
          selectedCount += item.quantity;
          totalPrice += item.price * item.quantity;
        }
      });
    });

    const allChecked =
      cartGroups.length > 0 &&
      cartGroups.every(
        (group) =>
          group.items.length > 0 && group.items.every((item) => item.invalid || item.checked)
      );

    this.setData({
      totalPrice: totalPrice.toFixed(2),
      selectedCount,
      invalidCount: dataInvalidCount, // 使用接口返回的失效商品数
      allChecked,
    });
  },

  showToast(message: string, type: "success" | "error" | "warning" | "info" = "success") {
    this.setData({
      toastConfig: {
        visible: true,
        message,
        type,
      },
    });

    setTimeout(() => {
      this.setData({
        "toastConfig.visible": false,
      });
    }, 2000);
  },

  onToastClose() {
    this.setData({
      "toastConfig.visible": false,
    });
  },

  /**
   * 显示登录引导弹窗
   * @param pendingAction 登录成功后需要执行的回调函数
   */
  showLoginGuide(pendingAction?: () => void) {
    // 保存待执行的操作
    if (pendingAction) {
      this.setData({
        pendingActionAfterLogin: pendingAction,
      });
    }

    // 隐藏自定义 TabBar，避免弹窗被挡住
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: true });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: true,
    });
  },

  /**
   * 隐藏登录引导弹窗
   */
  hideLoginGuide() {
    // 恢复显示自定义 TabBar
    try {
      // @ts-ignore
      const tabbar = this.getTabBar?.();
      if (tabbar && tabbar.setData) {
        tabbar.setData({ hidden: false });
      }
    } catch (e) {
      // 静默处理错误
    }

    this.setData({
      showLoginModal: false,
    });
  },

  /**
   * 处理登录引导弹窗的登录事件
   */
  handleLogin(e: any) {
    // 隐藏弹窗
    this.hideLoginGuide();

    // 检查事件数据
    if (!e || !e.detail || !e.detail.phoneAuthData) {
      this.showToast("登录数据获取失败", "error");
      return;
    }

    // 构造正确的事件对象格式给登录处理方法
    const phoneAuthEvent = {
      detail: e.detail.phoneAuthData,
    };

    // 处理登录逻辑
    this.processLogin(phoneAuthEvent);
  },

  /**
   * 处理登录逻辑
   */
  async processLogin(e: any) {
    const that = this as any;

    if (!e || !e.detail) {
      that.showToast?.("授权数据获取失败", "error");
      return;
    }

    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      that.showToast?.("需要手机号授权", "warning");
      return;
    }

    // 显示加载状态（使用全局 loading）
    uiStore.showLoading("登录中...");

    try {
      // 获取登录凭证
      const loginRes = await new Promise<any>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject,
        });
      });

      if (!loginRes.code) {
        throw new Error("登录凭证获取失败");
      }

      // 调用登录API
      const response = await AuthApi.wechatLogin({
        code: loginRes.code,
        encryptedData: e.detail?.encryptedData,
        iv: e.detail?.iv,
        userInfo: e.detail?.userInfo
          ? {
              nickName: e.detail.userInfo.nickName,
              avatarUrl: e.detail.userInfo.avatarUrl,
              gender: e.detail.userInfo.gender,
            }
          : undefined,
      });

      if (!response.success || !response.data) {
        throw new Error(response.message || "登录失败");
      }

      const data = response.data;

      // 设置用户数据
      userStore.setUser(data.user as any);
      userStore.setAuth({
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
      });

      uiStore.hideLoading();
      that.showToast("登录成功", "success");

      // 登录成功后获取优惠券数量
      couponsStore.fetchSummary({ skipCache: true }).catch(() => {
        // 静默处理错误
      });

      // 执行登录前保存的操作
      if (that.data.pendingActionAfterLogin) {
        const action = that.data.pendingActionAfterLogin;
        // 清空保存的操作
        that.setData({ pendingActionAfterLogin: null });
        // 延迟执行，确保登录成功提示显示后再执行
        setTimeout(() => {
          try {
            action();
          } catch (error) {
            console.error("执行登录后操作失败:", error);
          }
        }, 500);
      } else {
        // 如果没有待执行的操作，刷新购物车数据
        this.loadCartData();
      }

    } catch (error: any) {
      uiStore.hideLoading();
      that.showToast(error?.message || "登录失败", "error");
    }
  },
});
