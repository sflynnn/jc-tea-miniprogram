// pages/address-list/address-list.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import { AddressApi, type AddressInfo } from "../../../../services/api/address";

Page({
  data: {
    addresses: [] as AddressInfo[],
    loading: true,
    isEmpty: false,
    total: 0,
    maxCount: 10,
    showDeleteConfirm: false,
    deleteAddressId: 0,
    deleteAddressName: "",
    // 选择模式（从确认订单等页面进入）
    isSelectMode: false,
  },

  onLoad(options: any) {
    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/pages/address-list/address-list");

    // 选择模式：通过 query select=true 进入
    const isSelectMode =
      options?.select === "true" || options?.select === true || options?.select === "1";
    this.setData({ isSelectMode });

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    // 设置页面标题
    wx.setNavigationBarTitle({
      title: "地址管理",
    });

    // 加载地址列表
    this.loadAddressList();
  },

  onShow() {
    // 页面显示时刷新地址列表
    this.loadAddressList();
  },

  // 加载地址列表
  async loadAddressList() {
    try {
      this.setData({ loading: true });

      const response = await AddressApi.getAddressList();

      if (response.success && response.data) {
        const { addresses, total, maxCount } = response.data;
        this.setData({
          addresses: addresses || [],
          total,
          maxCount,
          isEmpty: (addresses || []).length === 0,
          loading: false,
        });
      } else {
        // 静默处理错误
        wx.showToast({
          title: response.message || "获取地址失败",
          icon: "none",
        });
        this.setData({ loading: false, isEmpty: true });
      }
    } catch (error) {
      // 静默处理错误
      wx.showToast({
        title: "网络错误，请稍后重试",
        icon: "none",
      });
      this.setData({ loading: false, isEmpty: true });
    }
  },

  // 新建地址
  onAddAddress() {
    // 检查地址数量限制
    if (this.data.addresses.length >= this.data.maxCount) {
      wx.showModal({
        title: "提示",
        content: `最多只能添加${this.data.maxCount}个地址，请先删除不常用的地址`,
        showCancel: false,
      });
      return;
    }

    wx.navigateTo({
      url: "/subpackages/address/pages/address-edit/address-edit",
    });
  },

  // 编辑地址
  onEditAddress(e: any) {
    const addressId = e.currentTarget.dataset.id;
    wx.navigateTo({
      url: `/subpackages/address/pages/address-edit/address-edit?id=${addressId}`,
    });
  },

  // 显示删除确认弹窗
  onShowDeleteConfirm(e: any) {
    const addressId = e.currentTarget.dataset.id;
    const addressName = e.currentTarget.dataset.name;

    this.setData({
      showDeleteConfirm: true,
      deleteAddressId: addressId,
      deleteAddressName: addressName,
    });
  },

  // 隐藏删除确认弹窗
  onHideDeleteConfirm() {
    this.setData({
      showDeleteConfirm: false,
      deleteAddressId: 0,
      deleteAddressName: "",
    });
  },

  // 确认删除地址
  async onConfirmDelete() {
    const { deleteAddressId } = this.data;

    try {
      uiStore.showLoading("删除中...");

      const response = await AddressApi.deleteAddress(deleteAddressId);
      if (response.success) {
        wx.showToast({
          title: "删除成功",
          icon: "success",
        });

        // 重新加载列表
        this.loadAddressList();
      } else {
        wx.showToast({
          title: response.message || "删除失败",
          icon: "none",
        });
      }
    } catch (error) {
      // 静默处理错误
      wx.showToast({
        title: "网络错误，请稍后重试",
        icon: "none",
      });
    } finally {
      uiStore.hideLoading();
      this.onHideDeleteConfirm();
    }
  },

  // 选择地址（用于选择模式）
  onSelectAddress(e: any) {
    const address = e.currentTarget.dataset.address;

    // 仅在选择模式下回传地址
    if (this.data.isSelectMode) {
      // 通过 eventChannel 回传（与 navigateTo events 配合）
      const eventChannel = (this as any).getOpenerEventChannel?.();
      eventChannel?.emit("onAddressSelect", address);

      // 兼容旧逻辑：直接调用上一页回调
      const pages = getCurrentPages();
      const prevPage = pages[pages.length - 2];
      if (prevPage && typeof (prevPage as any).onAddressSelected === "function") {
        (prevPage as any).onAddressSelected(address);
      }

      wx.navigateBack();
    }
  },
});
