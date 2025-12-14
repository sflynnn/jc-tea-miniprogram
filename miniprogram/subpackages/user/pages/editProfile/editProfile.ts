// pages/editProfile/editProfile.ts
import { uiStore, createStoreBindings } from "../../../../store/index";
import { appStore } from "../../../../store/app";
import { userStore } from "../../../../store/user";
import { AuthApi } from "../../../../services/api/auth";
import { getCurrentApiConfig } from "../../../../config/api";
// import regionOptions, { RegionItem } from "../../../../utils/region"; // 不再需要自定义地区数据

Page({
  data: {
    defaultAvatar:
      "https://mmbiz.qpic.cn/mmbiz/icTdbqWNOwNRna42FI242Lcia07jQodd2FJGIYQfG0LAJGFxM4FbnQP6yfMxBgJ0F3YRqJCJ1aPAK2dQagdusBZg/0",
    userInfo: {
      nickname: "",
      avatarUrl: "",
      gender: 0,
      phone: "",
      birthday: "",
      province: "",
      city: "",
      district: "",
      areaCode: "", // 新增：6位行政区划码
      regionArray: [] as string[], // 原生级联选择器的值数组 [省, 市, 区]
    },
    formattedPhone: "",
    canEditBirthDate: true,
    saving: false,
    customItem: "全部", // 原生picker的自定义选项文本
    showBirthTip: false,
  },

  onLoad() {
    // 绑定 ui store（用于全局 loading）
    (this as any).uiStoreBindings = createStoreBindings(this, {
      store: uiStore,
      fields: ["loading"],
      actions: [],
    });

    // 设置当前页面
    uiStore.setCurrentPage("/pages/editProfile/editProfile");

    // 初始化用户信息
    this.initUserInfo();
  },

  onReady() {},

  onUnload() {
    // 清理 store 绑定
    if ((this as any).uiStoreBindings) {
      (this as any).uiStoreBindings.destroyStoreBindings();
    }

    // 设置需要刷新用户页面的标记
    appStore.setPageRefreshFlag("userProfile", true);
  },

  // 解析城市字符串为地区数组
  parseCityStringToArray(cityString: string): string[] {
    if (!cityString) return [];

    // 简单的解析逻辑：假设城市字符串格式为 "省 市 区"
    const parts = cityString.split(" ").filter((part) => part.trim());
    return parts;
  },

  // 根据用户数据构建地区数组（优先使用分省市区字段）
  buildRegionArray(user: any): string[] {
    const regionParts = [user?.province, user?.city, user?.district].filter(Boolean) as string[];
    if (regionParts.length > 0) {
      return regionParts;
    }
    return this.parseCityStringToArray(user?.city || "");
  },

  // 将地区数组格式化为展示文本
  formatRegionToText(regionArray: string[], fallback?: string): string {
    if (regionArray && regionArray.length > 0) {
      return regionArray.filter(Boolean).join(" ");
    }
    return fallback || "";
  },

  // 初始化用户信息
  initUserInfo() {
    const user = userStore.user;
    if (user) {
      const formattedPhone = this.formatPhone(user.phone);
      const canEditBirthDate = !user.birthday; // 如果已有生日则不可修改
      const regionArray = this.buildRegionArray(user);
      const cityText = this.formatRegionToText(regionArray, user.city || "");

      this.setData({
        userInfo: {
          nickname: user.nickname || "",
          avatarUrl: user.avatarUrl || "",
          gender: user.gender || 0,
          phone: user.phone || "",
          birthday: user.birthday || "",
          province: user.province || "",
          city: cityText,
          district: user.district || "",
          areaCode: user.areaCode || "", // 新增：初始化areaCode
          regionArray: regionArray,
        },
        formattedPhone,
        canEditBirthDate,
      });
    }
  },

  // 格式化手机号显示
  formatPhone(phone: string) {
    if (!phone) return "";
    if (phone.length === 11) {
      return phone.replace(/(\d{3})\d{4}(\d{4})/, "$1****$2");
    }
    return phone;
  },

  // 头像选择事件
  async onChooseAvatar(e: any) {
    const { avatarUrl } = e.detail;

    if (!avatarUrl) {
      uiStore.showToast("头像选择失败", "error");
      return;
    }

    try {
      uiStore.showLoading("正在上传头像...");

      // 检查文件大小（5MB限制）
      try {
        const fileSystem = wx.getFileSystemManager();
        const fileInfo = await new Promise<any>((resolve, reject) => {
          fileSystem.getFileInfo({
            filePath: avatarUrl,
            success: resolve,
            fail: reject,
          });
        });

        if (fileInfo.size > 5 * 1024 * 1024) {
          throw new Error("头像文件过大，请选择小于5MB的图片");
        }
      } catch (error) {
        console.warn("文件大小检查跳过:", error);
      }

      // 上传头像到服务器
      const uploadRes = await this.uploadAvatarToServer(avatarUrl);

      if (uploadRes.success || uploadRes.code === "0000") {
        // 使用接口返回的fileUrl更新用户头像
        if (uploadRes.data && uploadRes.data.fileInfo && uploadRes.data.fileInfo.fileUrl) {
          userStore.updateUser({ avatarUrl: uploadRes.data.fileInfo.fileUrl });

          // 更新页面数据
          this.setData({
            "userInfo.avatarUrl": uploadRes.data.fileInfo.fileUrl,
          });
        }

        uiStore.hideLoading();
        uiStore.showToast("头像更新成功", "success");
      } else {
        throw new Error(uploadRes.message || "头像上传失败");
      }
    } catch (error: any) {
      uiStore.hideLoading();
      console.error("头像更新失败:", error);

      const errorMessage = error.message || "头像更新失败";
      uiStore.showToast(errorMessage, "error");
    }
  },

  // 上传头像到服务器
  async uploadAvatarToServer(avatarUrl: string, options: { quality?: number } = {}): Promise<any> {
    const apiConfig = getCurrentApiConfig();
    const baseUrl = apiConfig.BASE_URL;

    // 检查用户登录状态
    const accessToken = userStore.accessToken;
    if (!accessToken) {
      throw new Error("用户未登录，请先登录");
    }

    const quality = Math.max(60, Math.min(100, options.quality || 85));

    return new Promise((resolve, reject) => {
      wx.uploadFile({
        url: `${baseUrl}/api/miniprogram/app/user/avatar/upload/`,
        filePath: avatarUrl,
        name: "file",
        timeout: 30000,
        formData: {
          quality: quality.toString(),
        },
        header: {
          Authorization: `Bearer ${accessToken}`,
        },
        success: (res) => {
          try {
            if (res.statusCode === 200) {
              const result = JSON.parse(res.data);
              if (result.success || result.code === "0000") {
                resolve(result);
              } else {
                reject(new Error(result.message || "服务器返回错误"));
              }
            } else {
              reject(new Error(`服务器响应错误 ${res.statusCode}`));
            }
          } catch (e) {
            reject(new Error("服务器响应格式错误"));
          }
        },
        fail: (error) => {
          let errorMessage = "上传失败";
          if (error.errMsg) {
            if (error.errMsg.includes("timeout")) {
              errorMessage = "上传超时，请检查网络连接";
            } else if (error.errMsg.includes("socket hang up")) {
              errorMessage = "网络连接异常，请检查网络";
            } else if (error.errMsg.includes("url not in domain list")) {
              errorMessage = "网络配置错误，请联系技术支持";
            }
          }
          reject(new Error(errorMessage));
        },
      });
    });
  },

  // 昵称输入
  onNicknameInput(e: any) {
    this.setData({
      "userInfo.nickname": e.detail.value,
    });
  },

  // 性别选择
  onGenderSelect(e: any) {
    const gender = parseInt(e.currentTarget.dataset.gender);
    this.setData({
      "userInfo.gender": gender,
    });
  },

  // 微信授权获取手机号
  async onGetPhoneNumber(e: any) {
    if (e.detail.errMsg !== "getPhoneNumber:ok") {
      wx.showToast({
        title: "授权失败，请重试",
        icon: "error",
      });
      return;
    }

    try {
      uiStore.showLoading("绑定中...");

      // 获取微信登录code（用于获取sessionKey）
      const loginRes = await new Promise<any>((resolve, reject) => {
        wx.login({
          success: resolve,
          fail: reject,
        });
      });

      if (!loginRes.code) {
        throw new Error("获取登录凭证失败");
      }

      // 调用后端接口绑定手机号
      // 注意：这里传的是code，后端接口参数名虽然是sessionKey，但实际应该传code
      // 后端会用这个code向微信服务器换取真正的sessionKey来解密手机号
      const result = await AuthApi.bindPhone({
        sessionKey: loginRes.code,
        encryptedData: e.detail.encryptedData,
        iv: e.detail.iv,
      });

      if (result.success || result.code === "0000") {
        uiStore.hideLoading();
        wx.showToast({
          title: "手机号绑定成功",
          icon: "success",
        });

        // 重新获取用户信息以更新手机号显示
        setTimeout(() => {
          (this as any).refreshUserData();
        }, 1000);
      } else {
        throw new Error(result.message || "绑定失败");
      }
    } catch (error: any) {
      uiStore.hideLoading();
      console.error("绑定手机号失败:", error);
      wx.showToast({
        title: error.message || "绑定失败，请重试",
        icon: "error",
      });
    }
  },

  // 刷新用户数据
  async refreshUserData() {
    try {
      const response = await AuthApi.getUserProfile();
      if (response.success || response.code === "0000") {
        userStore.setUser(response.data);
        (this as any).initUserInfo();
      }
    } catch (error) {
      console.error("刷新用户数据失败:", error);
    }
  },

  // 生日选择
  onBirthDateChange(e: any) {
    this.setData({
      "userInfo.birthday": e.detail.value,
    });
  },

  // 地区选择器变化事件（原生picker）
  onRegionChange(e: any) {
    const value = e.detail.value; // 地区名称数组：["省", "市", "区"]
    const code = e.detail.code; // 地区代码数组：["省code", "市code", "匾code"]

    // 提取6位区域码（取区级代码的前6位）
    let areaCode = "";
    if (code && code.length >= 3 && code[2]) {
      // 区级代码通常是完整的行政区划码，取前6位
      areaCode = code[2].substring(0, 6);
    }

    // 构建城市显示文本（省市区）
    const cityText = this.formatRegionToText(value);

    this.setData({
      "userInfo.regionArray": value,
      "userInfo.city": cityText,
      "userInfo.province": value[0] || "",
      "userInfo.district": value[2] || "",
      "userInfo.areaCode": areaCode, // 新增：保存区域码
    });
  },

  // 生日提示点击
  onBirthTipTap() {
    // 显示左上角提示
    this.setData({ showBirthTip: true });
    setTimeout(() => {
      this.setData({ showBirthTip: false });
    }, 2000);
  },

  // 保存个人信息
  async onSave() {
    const userInfo = this.data.userInfo;

    // 基本验证
    if (!userInfo.nickname.trim()) {
      uiStore.showToast("请输入姓名", "error");
      return;
    }

    try {
      this.setData({ saving: true });

      // 准备更新个人信息的数据
      const updateData: any = {
        nickname: userInfo.nickname.trim(),
      };

      // 只添加非空字段
      if (userInfo.gender > 0) {
        updateData.gender = userInfo.gender;
      }

      if (userInfo.birthday) {
        updateData.birthday = userInfo.birthday; // 使用birthday字段名
      }

      // 省市区信息（接口字段：province/city/district/areaCode）
      const regionArray = userInfo.regionArray || [];
      if (regionArray.length > 0) {
        const [province, city, district] = regionArray;
        if (province) {
          updateData.province = province;
        }
        if (city) {
          updateData.city = city;
        }
        if (district) {
          updateData.district = district;
        }
        // 新增：传递areaCode（如果有的话）
        if (userInfo.areaCode) {
          // 使用AuthApi的验证方法校验areaCode格式
          if (AuthApi.validateAreaCode(userInfo.areaCode)) {
            updateData.areaCode = userInfo.areaCode;
          } else {
            console.warn("areaCode格式不正确，跳过传递:", userInfo.areaCode);
          }
        }
      } else if (userInfo.city) {
        // 兼容已有城市字符串（仅城市）
        updateData.city = userInfo.city;
      }

      // 调用更新个人信息接口
      const response = await AuthApi.updateProfile(updateData);

      if (response.success || response.code === "0000") {
        // 优先使用服务端返回的数据更新本地store，确保与后端一致
        if (response.data) {
          userStore.setUser(response.data);
        } else {
          const storeUpdateData = {
            nickname: updateData.nickname,
            gender: updateData.gender,
            birthday: updateData.birthday, // store中统一使用birthday
            province: updateData.province,
            city: updateData.city,
            district: updateData.district,
          };

          userStore.updateUser(storeUpdateData);
        }

        uiStore.showToast("保存成功", "success");

        // 延迟返回上一页
        setTimeout(() => {
          wx.navigateBack();
        }, 1000);
      } else {
        throw new Error(response.message || "保存失败");
      }
    } catch (error: any) {
      console.error("保存个人信息失败:", error);
      uiStore.showToast(error.message || "保存失败", "error");
    } finally {
      this.setData({ saving: false });
    }
  },
});
