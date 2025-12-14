// pages/address-edit/address-edit.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { userStore } from "../../../../store/user";
import {
  AddressApi,
  type AddressInfo,
  type CreateAddressRequest,
  type UpdateAddressRequest,
  type WechatAddressInfo,
} from "../../../../services/api/address";

interface FormData {
  contactName: string;
  contactPhone: string;
  province: string;
  city: string;
  district: string;
  areaCode: string; // 6位行政区划码
  addressDetail: string;
  postalCode: string;
  tag: string;
  isDefault: number; // 0 或 1
}

Page({
  data: {
    isEditMode: false,
    addressId: 0,
    loading: false,

    // 表单数据
    formData: {
      contactName: "",
      contactPhone: "",
      province: "",
      city: "",
      district: "",
      areaCode: "", // 6位行政区划码
      addressDetail: "",
      postalCode: "",
      tag: "公司",
      isDefault: 0,
    } as FormData,

    // 标签选项
    tagOptions: [
      { label: "公司", value: "公司" },
      { label: "家", value: "家" },
      { label: "学校", value: "学校" },
    ],

    // 表单验证
    nameError: "",
    phoneError: "",
    addressError: "",
  },

  onLoad(options: any) {
    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/pages/address-edit/address-edit");

    // 检查登录状态
    if (!userStore.isLoggedIn) {
      wx.navigateBack();
      return;
    }

    const addressId = options?.id ? parseInt(options.id) : 0;
    if (addressId) {
      // 编辑模式
      this.setData({
        isEditMode: true,
        addressId,
      });
      wx.setNavigationBarTitle({ title: "编辑地址" });
      this.loadAddressDetail(addressId);
    } else {
      // 新建模式
      wx.setNavigationBarTitle({ title: "添加地址" });
    }
  },

  // 加载地址详情
  async loadAddressDetail(id: number) {
    try {
      this.setData({ loading: true });

      const response = await AddressApi.getAddressDetail(id);
      if (response.success && response.data) {
        const address = response.data;
        this.setData({
          formData: {
            contactName: address.contactName,
            contactPhone: address.contactPhone,
            province: address.province,
            city: address.city,
            district: address.district,
            areaCode: address.areaCode || "", // 加载areaCode
            addressDetail: address.addressDetail,
            postalCode: address.postalCode || "",
            tag: address.tag || "公司",
            isDefault: address.isDefault,
          },
        });
      } else {
        wx.showToast({
          title: response.message || "获取地址信息失败",
          icon: "none",
        });
      }
    } catch (error) {
      console.error("获取地址详情出错:", error);
      wx.showToast({
        title: "网络错误，请稍后重试",
        icon: "none",
      });
    } finally {
      this.setData({ loading: false });
    }
  },

  // 输入框变化处理
  onInputChange(e: any) {
    const { field } = e.currentTarget.dataset;
    const { value } = e.detail;

    this.setData({
      [`formData.${field}`]: value,
      // 清除相关错误提示
      nameError: "",
      phoneError: "",
      addressError: "",
    });
  },

  // 标签选择
  onTagChange(e: any) {
    const tag = e.currentTarget.dataset.tag;
    this.setData({
      "formData.tag": tag,
    });
  },

  // 默认地址开关
  onDefaultChange(e: any) {
    const { value } = e.detail;
    this.setData({
      "formData.isDefault": value ? 1 : 0,
    });
  },

  // 调用微信选择地址 API（共享方法）
  _callWechatChooseAddress() {
    wx.chooseAddress({
      success: (res) => {
        // 解析微信地址信息
        const wechatAddress: WechatAddressInfo = {
          userName: res.userName || "",
          postalCode: res.postalCode || "",
          provinceName: res.provinceName || "",
          cityName: res.cityName || "",
          countyName: res.countyName || "",
          detailInfo: res.detailInfo || "",
          nationalCode: res.nationalCode || "",
          telNumber: res.telNumber || "",
        };

        const parsedAddress = AddressApi.parseWechatAddress(wechatAddress);

        // 更新表单数据（合并微信地址数据）
        const currentFormData = this.data.formData;
        this.setData({
          formData: {
            ...currentFormData,
            contactName: parsedAddress.contactName || currentFormData.contactName,
            contactPhone: parsedAddress.contactPhone || currentFormData.contactPhone,
            province: parsedAddress.province || currentFormData.province,
            city: parsedAddress.city || currentFormData.city,
            district: parsedAddress.district || currentFormData.district,
            areaCode: parsedAddress.areaCode || currentFormData.areaCode, // 合并areaCode
            addressDetail: parsedAddress.addressDetail || currentFormData.addressDetail,
            postalCode: parsedAddress.postalCode || currentFormData.postalCode,
          },
        });

        wx.showToast({
          title: "导入成功",
          icon: "success",
        });
      },
      fail: (error) => {
        console.error("选择地址失败:", error);

        // 用户取消选择
        if (error.errMsg.includes("cancel")) {
          return;
        }

        // 用户拒绝授权
        if (error.errMsg.includes("auth deny") || error.errMsg.includes("authorize")) {
          wx.showModal({
            title: "需要授权",
            content: "需要获取您的微信收货地址，以便快速填写地址信息",
            confirmText: "去设置",
            success: (res) => {
              if (res.confirm) {
                wx.openSetting();
              }
            },
          });
          return;
        }

        // 其他错误
        wx.showToast({
          title: "获取地址失败",
          icon: "none",
        });
      },
    });
  },

  // 选择地址（点击地址字段时调用）
  onChooseAddress() {
    // 跳转到地图选点页面
    wx.navigateTo({
      url: "/subpackages/address/pages/map-location/map-location",
    });
  },

  // 接收地图选点返回的数据
  onLocationSelected(location: any) {
    // 更新表单数据
    this.setData({
      formData: {
        ...this.data.formData,
        province: location.province || "",
        city: location.city || "",
        district: location.district || "",
        areaCode: location.areaCode || location.adcode || "", // 支持areaCode或腾讯地图的adcode
        addressDetail: location.addressDetail || location.address || location.name || "",
      },
    });

    wx.showToast({
      title: "位置选择成功",
      icon: "success",
    });
  },

  // 微信导入地址（点击微信导入按钮时调用）
  onImportFromWechat() {
    this._callWechatChooseAddress();
  },

  // 表单验证
  validateForm(): boolean {
    const { formData } = this.data;
    let isValid = true;

    // 验证姓名
    if (!formData.contactName.trim()) {
      this.setData({ nameError: "请输入收货人姓名" });
      isValid = false;
    } else if (!/^[\u4e00-\u9fa5a-zA-Z\s]{1,20}$/.test(formData.contactName.trim())) {
      this.setData({ nameError: "姓名格式不正确" });
      isValid = false;
    }

    // 验证手机号
    if (!formData.contactPhone.trim()) {
      this.setData({ phoneError: "请输入手机号码" });
      isValid = false;
    } else if (!/^1[3-9]\d{9}$/.test(formData.contactPhone.trim())) {
      this.setData({ phoneError: "请输入正确的手机号码" });
      isValid = false;
    }

    // 验证地址
    if (!formData.province || !formData.city || !formData.district) {
      this.setData({ addressError: "请选择完整的地址信息" });
      isValid = false;
    } else if (!formData.addressDetail.trim()) {
      this.setData({ addressError: "请输入详细地址" });
      isValid = false;
    }

    return isValid;
  },

  // 保存地址
  async onSave() {
    if (!this.validateForm()) {
      return;
    }

    try {
      uiStore.showLoading(this.data.isEditMode ? "更新中..." : "保存中...");

      const { formData, isEditMode, addressId } = this.data;

      let response;
      if (isEditMode) {
        // 更新地址
        const updateData: UpdateAddressRequest = {
          id: addressId,
          ...formData,
        };
        response = await AddressApi.updateAddress(updateData);
      } else {
        // 创建新地址
        const createData: CreateAddressRequest = {
          contactName: formData.contactName,
          contactPhone: formData.contactPhone,
          province: formData.province,
          city: formData.city,
          district: formData.district,
          areaCode: formData.areaCode || undefined, // 传递areaCode
          addressDetail: formData.addressDetail,
          postalCode: formData.postalCode,
          tag: formData.tag,
          isDefault: formData.isDefault,
        };
        response = await AddressApi.createAddress(createData);
      }

      if (response.success) {
        wx.showToast({
          title: isEditMode ? "更新成功" : "保存成功",
          icon: "success",
        });

        // 延迟返回上一页
        setTimeout(() => {
          wx.navigateBack();
        }, 1500);
      } else {
        wx.showToast({
          title: response.message || "操作失败",
          icon: "none",
        });
      }
    } catch (error) {
      console.error("保存地址出错:", error);
      wx.showToast({
        title: "网络错误，请稍后重试",
        icon: "none",
      });
    } finally {
      uiStore.hideLoading();
    }
  },

  // 删除地址
  async onDelete() {
    const { addressId } = this.data;

    wx.showModal({
      title: "删除地址",
      content: "确定要删除这个地址吗？",
      confirmText: "删除",
      confirmColor: "#dc2626",
      success: async (res) => {
        if (res.confirm) {
          try {
            uiStore.showLoading("删除中...");

            const response = await AddressApi.deleteAddress(addressId);
            if (response.success) {
              wx.showToast({
                title: "删除成功",
                icon: "success",
              });

              // 延迟返回上一页
              setTimeout(() => {
                wx.navigateBack();
              }, 1500);
            } else {
              wx.showToast({
                title: response.message || "删除失败",
                icon: "none",
              });
            }
          } catch (error) {
            console.error("删除地址出错:", error);
            wx.showToast({
              title: "网络错误，请稍后重试",
              icon: "none",
            });
          } finally {
            uiStore.hideLoading();
          }
        }
      },
    });
  },
});
