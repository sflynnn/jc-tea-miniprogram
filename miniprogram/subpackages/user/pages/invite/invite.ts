import { inviteStore } from "../../../../store/invite";
import { userStore } from "../../../../store/user";
import inviteApi from "../../../../services/api/invite";
import { uiStore } from "../../../../store/ui";

Page({
  data: {
    statistics: null as any,
    rewardList: [] as any[],
    isLoggedIn: false,
    qrcodeData: "",
    posterTempPath: "",
    showShareModal: false, // 分享预览弹窗
    isClicked: false, // 按钮点击状态
    // 兼容性：保留拖拽状态用于图标切换
    isDragging: false,
    // 海报是否已生成（用于切换操作按钮）
    isPosterGenerated: false,
    // 生成海报弹窗控制
    showGeneratePosterModal: false,
    // 生成海报弹窗是否已生成
    isGeneratedInModal: false,
  },

  onLoad() {
    this.setData({ isLoggedIn: userStore.isLoggedIn });
    this.loadData();
    this.initCanvas();
  },

  onReady() {
    // 页面渲染完成后再初始化canvas，确保DOM已准备好
    this.initCanvas();
  },

  // 初始化canvas上下文
  initCanvas() {
    try {
      const canvasId = "inviteCanvas";
      const ctx = wx.createCanvasContext(canvasId, this);
      if (ctx) {
        (this as any).canvasCtx = ctx;
      }
    } catch (error) {
      console.error("初始化canvas异常:", error);
    }
  },

  async loadData() {
    // 加载统计数据与奖励历史
    await Promise.all([inviteStore.fetchStatistics(), inviteStore.fetchRewards()]);

    this.setData({
      statistics: inviteStore.statistics,
      rewardList: inviteStore.rewardList,
    });

    // 尝试加载小程序码（异步，不影响主要展示）
    try {
      const res = await inviteApi.getQrcode();
      const isSuccess =
        (res as any).code === 200 || (res as any).code === "0000" || (res as any).success === true;
      if (res && isSuccess && (res as any).data?.qrcodeData) {
        this.setData({ qrcodeData: (res as any).data.qrcodeData });
      }
    } catch (e) {
      // 静默处理
    }
  },

  onShare() {
    // 页面级分享由 onShareAppMessage 处理
  },

  onShareAppMessage() {
    const code =
      inviteStore.inviteCode || (inviteStore.statistics && inviteStore.statistics.inviteCode) || "";
    const user = userStore.user;
    const displayName = user?.realName || user?.nickname || "茶友";
    const levelName = user?.currentLevel?.name || "会员";
    const img =
      (this as any).data &&
      (this as any).data.posterTempPath &&
      (this as any).data.posterTempPath !== "preview"
        ? (this as any).data.posterTempPath
        : "/assets/images/poster.jpg";

    return {
      title: `${displayName}（${levelName}）邀请您加入敬昌号茶业，注册即享优惠`,
      path: `/pages/index/index?inviteCode=${code}`,
      imageUrl: img,
    };
  },

  // 点击分享按钮
  onShareTap() {
    // 显示生成海报弹窗（和点击生成图片按钮一样）
    this.onShowGeneratePosterModal();
  },

  // 显示分享预览弹窗
  showSharePreview() {
    this.setData({
      showShareModal: true,
    });
  },

  // 关闭分享预览弹窗
  hideSharePreview() {
    this.setData({
      showShareModal: false,
      isClicked: false, // 恢复black图片
    });
  },

  // 分享给好友
  onShareToFriends() {
    this.hideSharePreview();
    this.onShare();
  },

  // 生成邀请海报
  onGenerateInvitePoster() {
    // 显示生成海报弹窗
    this.onShowGeneratePosterModal();
  },

  // 在预览内点击生成海报按钮
  onGenerateFromModal() {
    // 清空旧路径并重置状态
    this.setData({ posterTempPath: "", isPosterGenerated: false });
    // 生成海报并跳过系统预览
    this.generatePoster({ skipPreview: true });
  },

  // 分享图片给朋友
  onShareImageToFriends() {
    const img = this.data.posterTempPath;
    if (!img || img === "preview") {
      uiStore.showToast("请先生成海报", "info");
      return;
    }

    wx.showShareImageMenu({
      path: img,
      success: () => {
        uiStore.showToast("分享成功", "success");
      },
      fail: () => {
        uiStore.showToast("分享取消", "info");
      },
    });
  },

  // 组件触发生成海报事件
  onPoster() {
    this.generatePoster();
  },

  // 点击微信好友分享按钮（开放分享）
  async onWeChatShare() {
    try {
      wx.updateShareMenu && wx.updateShareMenu({ withShareTicket: true });
    } catch (err) {
      console.warn("onWeChatShare异常:", err);
    }
  },

  async onGeneratePoster() {
    this.generatePoster();
  },

  // 下载图片（封装 getImageInfo）
  downloadImage(src: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!src) return reject(new Error("empty src"));
      wx.getImageInfo({
        src,
        success(res) {
          if (res.width === 0 || res.height === 0) {
            reject(new Error(`图片尺寸无效: ${res.width}x${res.height}`));
          } else {
            resolve(res.path);
          }
        },
        fail(err) {
          reject(err);
        },
      });
    });
  },

  // 处理base64图片数据并返回临时文件路径
  async processBase64Image(base64Data: string): Promise<string> {
    if (!base64Data || !base64Data.startsWith("data:image/")) {
      throw new Error("无效的base64图片数据格式");
    }

    const base64 = base64Data.split(",")[1];
    if (!base64) {
      throw new Error("base64数据为空");
    }

    let userDataPath = wx.env.USER_DATA_PATH;
    if (!userDataPath) {
      userDataPath = wx.env.USER_DATA_PATH || `${wx.env.USER_DATA_PATH}`;
    }
    const tempFilePath = `${userDataPath}/qrcode_${Date.now()}.png`;

    const fs = wx.getFileSystemManager();

    await new Promise<void>((resolve, reject) => {
      fs.writeFile({
        filePath: tempFilePath,
        data: base64,
        encoding: "base64",
        success: () => resolve(),
        fail: (err) => reject(new Error(`文件写入失败: ${err.errMsg}`)),
      });
    });

    const imageInfo = await new Promise<any>((resolve, reject) => {
      wx.getImageInfo({
        src: tempFilePath,
        success: resolve,
        fail: (err) => reject(new Error(`图片验证失败: ${err.errMsg}`)),
      });
    });

    if (imageInfo.width === 0 || imageInfo.height === 0) {
      throw new Error(`图片尺寸无效: ${imageInfo.width}x${imageInfo.height}`);
    }

    return tempFilePath;
  },

  // 获取二维码数据
  async getQrcodeData(): Promise<string> {
    try {
      if (this.data.qrcodeData) {
        return this.data.qrcodeData;
      }

      const res = await inviteApi.getQrcode({}, { showLoading: false });
      // 支持多种成功码判断，与 inviteStore 保持一致
      const isSuccess =
        (res as any).code === 200 || (res as any).code === "0000" || (res as any).success === true;

      if (res && isSuccess && (res as any).data?.qrcodeData) {
        const qrcodeData = (res as any).data.qrcodeData;
        this.setData({ qrcodeData });
        return qrcodeData;
      } else {
        throw new Error("API返回数据格式错误");
      }
    } catch (error) {
      throw error;
    }
  },

  async generatePoster(options?: { skipPreview?: boolean; fromModal?: boolean }) {
    const skipPreview = options?.skipPreview === true;
    const fromModal = options?.fromModal === true;
    const that = this as any;
    uiStore.showLoading("生成海报中...");

    try {
      const user = userStore.user;
      if (!user) {
        uiStore.showToast("请先登录", "info");
        return;
      }

      const avatar = user.avatarUrl || "";

      const qrcodeData = await this.getQrcodeData();

      let avatarPath = "";
      let qrcodePath = "";

      if (avatar) {
        try {
          avatarPath = await this.downloadImage(avatar);
        } catch (error) {
          // 头像处理失败，使用默认样式
        }
      }

      try {
        if (qrcodeData.startsWith("data:image/")) {
          qrcodePath = await this.processBase64Image(qrcodeData);
        } else {
          qrcodePath = await this.downloadImage(qrcodeData);
        }
      } catch (error) {
        qrcodePath = "";
      }

      const canvasId = "inviteCanvas";
      const canvasWidth = 300;
      const canvasHeight = 450;

      let ctx: any = wx.createCanvasContext(canvasId, this);
      if (!ctx) {
        throw new Error("无法创建canvas上下文");
      }

      await new Promise((resolve) => setTimeout(resolve, 300));

      try {
        ctx.setFillStyle("#ffffff");
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.setFillStyle("#ff0000");
        ctx.fillRect(0, 0, 50, 50);
      } catch (testError) {
        throw new Error("canvas基础功能不可用");
      }

      try {
        let posterPath = "";
        try {
          const info: any = await new Promise((resolve, reject) =>
            wx.getImageInfo({
              src: "/assets/images/poster.jpg",
              success: resolve,
              fail: reject,
            })
          );
          posterPath = info.path || info.src || "/assets/images/poster.jpg";
          if (
            typeof posterPath === "string" &&
            !posterPath.startsWith("/") &&
            !posterPath.startsWith("wxfile://") &&
            !/^https?:\/\//.test(posterPath)
          ) {
            posterPath = "/assets/images/poster.jpg";
          }
        } catch (e) {
          posterPath = "/assets/images/poster.jpg";
        }

        ctx.setFillStyle("#ffffff");
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        try {
          ctx.drawImage(posterPath, 0, 0, canvasWidth, canvasHeight);
        } catch (bgErr) {
          ctx.setFillStyle("#f7f3ea");
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        let qrPath = "";
        try {
          if (qrcodeData && qrcodeData.startsWith("data:image/")) {
            qrPath = await this.processBase64Image(qrcodeData);
          } else if (qrcodeData) {
            qrPath = await this.downloadImage(qrcodeData);
          }
        } catch (qrErr) {
          qrPath = "";
        }

        // 在左下角绘制二维码（如果有），绘制为圆形并添加白色外圈
        if (qrPath) {
          const qSize = 80;
          const qx = 20;
          const qy = canvasHeight - qSize - 20;
          const cx = qx + qSize / 2;
          const cy = qy + qSize / 2;
          const radius = qSize / 2;
          try {
            // 保存状态并创建圆形裁切区
            ctx.save();
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.clip();
            // 绘制二维码（会被裁切为圆形）
            ctx.drawImage(qrPath, qx, qy, qSize, qSize);
            // 恢复状态以绘制边框
            ctx.restore();

            // 绘制白色外圈（4px）
            ctx.setStrokeStyle("#ffffff");
            ctx.setLineWidth(4);
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
            ctx.stroke();

            ctx.setStrokeStyle("#e0e0e0");
            ctx.setLineWidth(1);
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
            ctx.stroke();
          } catch (drawQrErr) {
            // 二维码绘制失败
          }
        }
      } catch (err) {
        // 绘制出错
      }

      try {
        ctx.draw(false, () => {
          setTimeout(() => {
            wx.canvasToTempFilePath(
              {
                canvasId: canvasId,
                success: (res: any) => {
                  if (skipPreview && !fromModal) {
                    that.setData({ posterTempPath: res.tempFilePath, isPosterGenerated: true });
                  } else {
                    that.setData({ posterTempPath: res.tempFilePath, isPosterGenerated: true });
                  }

                  if (!skipPreview) {
                    try {
                      wx.previewImage({ urls: [res.tempFilePath] });
                    } catch (previewErr) {
                      // 预览失败
                    }
                  }

                  uiStore.showToast("海报生成成功", "success");
                },
                fail: () => {
                  that.setData({ posterTempPath: "preview" });
                  uiStore.showToast("预览模式：海报内容已绘制", "info");
                },
                complete: () => {
                  uiStore.hideLoading();
                },
              },
              that
            );
          }, 200);
        });
      } catch (drawError) {
        uiStore.showToast("绘制失败", "error");
        return;
      }
    } catch (error) {
      uiStore.showToast("生成失败", "error");
    }
  },

  // 关闭海报预览
  onClosePoster() {
    this.setData({ posterTempPath: "" });
  },

  // 显示生成海报弹窗
  onShowGeneratePosterModal() {
    this.setData({ showGeneratePosterModal: true });
  },

  // 关闭生成海报弹窗
  onCloseGeneratePosterModal() {
    this.setData({
      showGeneratePosterModal: false,
      isGeneratedInModal: false,
    });
  },

  // 从弹窗生成海报
  async onGeneratePosterFromModal() {
    try {
      // 先关闭弹窗，避免被全局 loading 遮挡
      this.setData({ showGeneratePosterModal: false });
      await this.generatePoster({ skipPreview: true, fromModal: true });

      // 生成成功后重新打开弹窗并设置生成状态
      this.setData({
        showGeneratePosterModal: true,
        isGeneratedInModal: true,
      });
      uiStore.showToast("海报生成成功", "success");
    } catch (error) {
      console.error("生成海报失败:", error);
      // 生成失败时重新打开弹窗（不改变状态）
      this.setData({ showGeneratePosterModal: true });
      uiStore.showToast("生成失败，请重试", "error");
    }
  },

  // 点击预览图保存到相册
  async onSavePoster() {
    const path = this.data.posterTempPath;
    if (!path) {
      uiStore.showToast("请先生成海报", "info");
      return;
    }

    try {
      const settings = await new Promise<any>((resolve) => wx.getSetting({ success: resolve }));
      if (!settings.authSetting || !settings.authSetting["scope.writePhotosAlbum"]) {
        // 请求权限
        const authRes: any = await new Promise((resolve) =>
          wx.authorize({
            scope: "scope.writePhotosAlbum",
            success: resolve,
            fail: resolve,
          })
        );
        if (authRes && authRes.errMsg && authRes.errMsg.includes("auth deny")) {
          wx.showModal({
            title: "需要保存权限",
            content: "请在设置中允许保存到相册",
            success() {
              wx.openSetting();
            },
          });
          return;
        }
      }

      await new Promise((resolve, reject) =>
        wx.saveImageToPhotosAlbum({
          filePath: path,
          success: resolve,
          fail: reject,
        })
      );
      uiStore.showToast("已保存到相册", "success");
      // 保存成功后关闭预览
      this.setData({ posterTempPath: "" });
    } catch (error) {
      uiStore.showToast("保存失败", "error");
    }
  },
  /**
   * 查看已发放奖励的详情或跳转到相关页面（优惠券/积分等）
   */
  onRewardAction(e: any) {
    const idx = e.currentTarget.dataset.index;
    const item = this.data.rewardList && this.data.rewardList[idx];
    if (!item) {
      uiStore.showToast("奖励不存在", "info");
      return;
    }

    // 优先判断是否为优惠券或积分，根据返回的字段做跳转
    const typeDisplay = (item.rewardTypeDisplay || "").toString();
    const reason = (item.reason || "").toString();

    const isCoupon = typeDisplay.includes("券") || reason.includes("券");
    const isPoints = typeDisplay.includes("积分") || reason.includes("积分");

    if (isCoupon) {
      wx.navigateTo({
        url: "/subpackages/coupon/pages/my-coupons/my-coupons",
      });
      return;
    }

    if (isPoints) {
      wx.navigateTo({
        url: "/subpackages/user/pages/points-history/points-history",
      });
      return;
    }

    // 其他情况展示详情弹窗
    wx.showModal({
      title: "奖励详情",
      content: `${item.rewardTypeDisplay}\n${item.reason || ""}\n金额：${item.rewardAmount || ""}\n状态：${item.statusDisplay || ""}`,
      showCancel: false,
    });
  },
});
