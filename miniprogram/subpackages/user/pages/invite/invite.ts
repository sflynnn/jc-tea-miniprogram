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
    // 全屏海报预览控制
    showFullPoster: false,
    // 生成后分享选项弹窗
    fullShareModal: false,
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
    console.log('初始化canvas上下文...');
    try {
      const canvasId = "inviteCanvas";
      const ctx = wx.createCanvasContext(canvasId, this);
      if (ctx) {
        console.log('canvas上下文初始化成功');
        // 存储canvas上下文供后续使用
        (this as any).canvasCtx = ctx;
      } else {
        console.error('canvas上下文初始化失败');
      }
    } catch (error) {
      console.error('初始化canvas异常:', error);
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
      if (res && (res as any).code === 200 && (res as any).data?.qrcodeData) {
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
    const code = inviteStore.inviteCode || (inviteStore.statistics && inviteStore.statistics.inviteCode) || "";
    const user = userStore.user;
    const displayName = user?.realName || user?.nickname || "茶友";
    const levelName = user?.currentLevel?.name || "会员";
    const img =
      (this as any).data && (this as any).data.posterTempPath && (this as any).data.posterTempPath !== "preview"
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
    // 打开一比一海报预览（使用 poster.jpg）
    this.showFullPosterPreview();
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

  // 显示全屏海报预览（使用 assets/poster.jpg）
  async showFullPosterPreview() {
    try {
      // 先尝试把项目内静态图片解析为可用本地路径
      const info: any = await new Promise((resolve, reject) =>
        wx.getImageInfo({
          src: '/assets/images/poster.jpg',
          success: resolve,
          fail: reject,
        })
      );
      // 规范化返回路径：若 getImageInfo 返回的是子包相对路径或非标准本地路径，使用绝对静态路径回退
      let localPath = info.path || info.src || '/assets/images/poster.jpg';
      if (
        typeof localPath === 'string' &&
        !localPath.startsWith('/') &&
        !localPath.startsWith('wxfile://') &&
        !/^https?:\/\//.test(localPath)
      ) {
        // 遇到像 "subpackages/user/pages/invite/assets/..." 之类的相对路径时回退
        localPath = '/assets/images/poster.jpg';
      }
      this.setData({
        posterTempPath: localPath,
        showFullPoster: true,
      });
    } catch (err) {
      console.warn('获取 poster 本地信息失败，直接使用静态路径，错误:', err);
      this.setData({
        posterTempPath: '/assets/images/poster.jpg',
        showFullPoster: true,
      });
    }
  },

  // 关闭全屏预览
  onCloseFullPoster() {
    this.setData({
      showFullPoster: false,
      posterTempPath: '',
    });
  },

  // 在全屏预览中先生成海报（包含小程序码），然后保存到相册
  async onFullPosterSave() {
    try {
      uiStore.showLoading("生成名片中...");
      // 清空之前的 posterTempPath，避免复用旧文件导致立即返回
      this.setData({ posterTempPath: '' });
      // 触发海报生成（会在内部异步设置 posterTempPath），跳过内置预览
      this.generatePoster({ skipPreview: true });

      // 等待 posterTempPath 被设置为有效路径（非空且非 'preview'）
      const timeout = 10000; // 10s
      const interval = 300;
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const path = this.data.posterTempPath;
        if (path && path !== 'preview') break;
        await new Promise((r) => setTimeout(r, interval));
      }

      // 检查结果
      const finalPath = this.data.posterTempPath;
      if (!finalPath || finalPath === 'preview') {
        wx.showToast({ title: "生成失败，请重试", icon: "none" });
        return;
      }
      // 调用已有的保存逻辑（会弹权限请求并保存）
      await this.onSavePoster();
      // 关闭全屏预览
      this.setData({ showFullPoster: false });
    } catch (err) {
      console.error('onFullPosterSave异常:', err);
      wx.showToast({ title: "保存失败", icon: "none" });
    } finally {
      uiStore.hideLoading();
    }
  },

  // 在全屏预览中点击微信分享：先生成海报并调用微信分享（imageUrl 指向生成的临时文件）
  async onFullPosterShare() {
    try {
      uiStore.showLoading("正在生成海报...");
      // 清空之前的 posterTempPath，避免复用旧文件导致立即显示弹窗
      this.setData({ posterTempPath: '' });
      // 触发海报生成，跳过内置预览
      this.generatePoster({ skipPreview: true });

      // 等待 posterTempPath 被设置为有效路径（非空且非 'preview'）
      const timeout = 15000;
      const interval = 300;
      const start = Date.now();
      while (Date.now() - start < timeout) {
        const path = this.data.posterTempPath;
        if (path && path !== "preview") break;
        await new Promise((r) => setTimeout(r, interval));
      }

      const finalPath = this.data.posterTempPath;
      if (!finalPath || finalPath === "preview") {
        wx.showToast({ title: "生成失败，请重试", icon: "none" });
        return;
      }

      // 显示自定义分享选择弹窗
      this.setData({ fullShareModal: true });
    } catch (err) {
      console.error("onFullPosterShare异常:", err);
      wx.showToast({ title: "分享失败", icon: "none" });
    } finally {
      uiStore.hideLoading();
    }
  },

  hideFullShareModal() {
    this.setData({ fullShareModal: false });
  },

  onFullShareToFriends() {
    const img = this.data.posterTempPath;
    if (!img || img === "preview") {
      wx.showToast({ title: "请先生成海报", icon: "none" });
      return;
    }
    try {
      uiStore.showLoading("正在准备分享...");
      // 确保分享菜单已开启
      wx.updateShareMenu && wx.updateShareMenu({ withShareTicket: true });
      const shareData = this.onShareAppMessage() || { title: "", path: "" };
      const payload = Object.assign({}, shareData, { imageUrl: img });
      // 在用户交互事件中直接调用分享接口
      // @ts-ignore
      (wx as any).shareAppMessage && (wx as any).shareAppMessage(payload);
      this.setData({ fullShareModal: false });
      uiStore.hideLoading();
    } catch (err) {
      console.error("onFullShareToFriends error", err);
      uiStore.hideLoading();
      wx.showToast({ title: "分享失败", icon: "none" });
    }
  },

  // 在预览内点击生成海报按钮
  onGenerateFromModal() {
    // 清空旧路径并重置状态
    this.setData({ posterTempPath: "", isPosterGenerated: false, pendingShareModal: false });
    // 生成海报并跳过系统预览
    this.generatePoster({ skipPreview: true });
  },

  // 更多：打开系统分享菜单供用户选择（朋友圈/收藏等）
  onOpenMoreShare() {
    wx.showShareMenu && wx.showShareMenu({ withShareTicket: true });
    this.setData({ fullShareModal: false });
  },

  // 通过 open-type=share 的按钮触发的回调，用于关闭分享弹窗（实际分享由 onShareAppMessage 处理）
  onShareButtonTap() {
    this.setData({ fullShareModal: false });
  },

  // 分享图片给朋友
  onShareImageToFriends() {
    const img = this.data.posterTempPath;
    if (!img || img === "preview") {
      wx.showToast({ title: "请先生成海报", icon: "none" });
      return;
    }

    wx.showShareImageMenu({
      path: img,
      success: (res) => {
        console.log("分享成功：", res);
        wx.showToast({ title: "分享成功", icon: "success" });
      },
      fail: (err) => {
        console.log("分享取消：", err);
        wx.showToast({ title: "分享取消", icon: "none" });
      },
    });
  },

 

 

  // 组件触发生成海报事件
  onPoster() {
    this.generatePoster();
  },

  // 点击微信好友分享按钮（开放分享）
  async onWeChatShare(e: any) {
    console.log('点击微信好友分享按钮', e);
    try {
      // 确保分享菜单可用
      wx.updateShareMenu && wx.updateShareMenu({ withShareTicket: true });

      // 注意：由于按钮有 open-type="share"，会自动调用 onShareAppMessage()
      // 这里只做一些准备工作，不需要手动调用分享接口
      console.log('分享按钮点击，等待系统调用 onShareAppMessage()');
    } catch (err) {
      console.warn("onWeChatShare异常:", err);
    }
  },

  async onGeneratePoster() {
    this.generatePoster();
  },

  // 测试二维码功能
  async testQrcode() {
    console.log('=== 测试二维码功能 ===');
    try {
      const qrcodeData = await this.getQrcodeData();
      console.log('测试成功，二维码数据:', qrcodeData.substring(0, 50) + '...');

      wx.showToast({ title: "二维码获取成功", icon: "success" });
    } catch (error) {
      console.error('测试失败:', error);
      wx.showToast({ title: "测试失败", icon: "none" });
    }
  },

  // 测试canvas基础功能
  async testCanvas() {
    console.log('=== 测试Canvas基础功能 ===');

    const testCanvasId = "inviteCanvas";
    const canvasWidth = 600;
    const canvasHeight = 900;

    try {
      const ctx = wx.createCanvasContext(testCanvasId, this);

      // 简单绘制
      ctx.setFillStyle('#ffffff');
      ctx.fillRect(0, 0, canvasWidth, canvasHeight);
      ctx.setFillStyle('#000000');
      ctx.setFontSize(24);
      ctx.setTextAlign('center');
      ctx.fillText('Canvas测试', canvasWidth / 2, canvasHeight / 2);

      ctx.draw(false, () => {
        console.log('Canvas绘制完成，开始导出...');
        wx.canvasToTempFilePath({
          canvasId: testCanvasId,
          success: (res: any) => {
            console.log('Canvas导出成功:', res.tempFilePath);
            wx.showToast({ title: "Canvas测试成功", icon: "success" });
          },
          fail: (err: any) => {
            console.error('Canvas导出失败:', err);
            wx.showToast({ title: "Canvas测试失败", icon: "none" });
          }
        }, this);
      });
    } catch (error) {
      console.error('Canvas测试异常:', error);
      wx.showToast({ title: "Canvas异常", icon: "none" });
    }
  },

  // 下载图片（封装 getImageInfo）
  downloadImage(src: string): Promise<string> {
    return new Promise((resolve, reject) => {
      if (!src) return reject(new Error("empty src"));
      console.log('开始下载图片:', src);
      wx.getImageInfo({
        src,
        success(res) {
          console.log('图片下载成功，路径:', res.path, '尺寸:', res.width, 'x', res.height);
          if (res.width === 0 || res.height === 0) {
            reject(new Error(`图片尺寸无效: ${res.width}x${res.height}`));
          } else {
            resolve(res.path);
          }
        },
        fail(err) {
          console.error('图片下载失败:', err);
          reject(err);
        },
      });
    });
  },

  // 处理base64图片数据并返回临时文件路径
  async processBase64Image(base64Data: string): Promise<string> {
    console.log('开始处理base64图片数据');

    if (!base64Data || !base64Data.startsWith('data:image/')) {
      throw new Error("无效的base64图片数据格式");
    }

    // 提取base64数据部分（去掉data:image/png;base64,前缀）
    const base64 = base64Data.split(',')[1];
    if (!base64) {
      throw new Error("base64数据为空");
    }

    console.log('base64数据长度:', base64.length);

        // 生成临时文件路径 - 尝试多种方式获取用户数据目录
        let userDataPath = wx.env.USER_DATA_PATH;
        if (!userDataPath) {
          // 兼容性处理
          userDataPath = wx.env.USER_DATA_PATH || `${wx.env.USER_DATA_PATH}`;
        }
        const tempFilePath = `${userDataPath}/qrcode_${Date.now()}.png`;
        console.log('临时文件路径:', tempFilePath);
        console.log('USER_DATA_PATH:', userDataPath);

    // 获取文件系统管理器
    const fs = wx.getFileSystemManager();

    // 将base64数据写入临时文件
    await new Promise<void>((resolve, reject) => {
      fs.writeFile({
        filePath: tempFilePath,
        data: base64,
        encoding: 'base64',
        success: () => {
          console.log('base64图片写入临时文件成功');
          resolve();
        },
        fail: (err) => {
          console.error('base64图片写入失败:', err);
          reject(new Error(`文件写入失败: ${err.errMsg}`));
        }
      });
    });

    // 验证图片是否有效
    const imageInfo = await new Promise<any>((resolve, reject) => {
      wx.getImageInfo({
        src: tempFilePath,
        success: (res) => {
          console.log('base64图片验证成功，尺寸:', res.width, 'x', res.height);
          resolve(res);
        },
        fail: (err) => {
          console.error('base64图片验证失败:', err);
          reject(new Error(`图片验证失败: ${err.errMsg}`));
        }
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
      console.log('开始获取二维码数据...');

      // 优先使用缓存的数据
      if (this.data.qrcodeData) {
        console.log('使用缓存的二维码数据');
        return this.data.qrcodeData;
      }

      // 调用API获取二维码（禁用自动loading，因为整体流程有loading控制）
      const res = await inviteApi.getQrcode({}, { showLoading: false });
      console.log('API响应:', res);

      if (res && (res as any).code === "0000" && (res as any).data?.qrcodeData) {
        const qrcodeData = (res as any).data.qrcodeData;
        console.log('获取到二维码数据，长度:', qrcodeData.length);

        // 缓存数据
        this.setData({ qrcodeData });

        return qrcodeData;
      } else {
        throw new Error("API返回数据格式错误");
      }
    } catch (error) {
      console.error('获取二维码数据失败:', error);
      throw error;
    }
  },

  async generatePoster(options?: { skipPreview?: boolean, fromModal?: boolean }) {
    const skipPreview = options?.skipPreview === true;
    const fromModal = options?.fromModal === true;
    const that = this as any;
    uiStore.showLoading("生成名片中...");

    try {
      console.log('=== 开始生成海报 ===');

      // 1. 获取用户信息
      const user = userStore.user;
      if (!user) {
        wx.showToast({ title: "请先登录", icon: "none" });
        return;
      }

      const code = inviteStore.inviteCode || (inviteStore.statistics && inviteStore.statistics.inviteCode) || "";
      const avatar = user.avatarUrl || "";
      const displayName = user.realName || user.nickname || "茶友";

      console.log('用户信息:', { displayName, code, avatar: avatar ? '有头像' : '无头像' });

      // 2. 获取二维码数据
      console.log('正在获取二维码数据...');
      const qrcodeData = await this.getQrcodeData();
      console.log('二维码数据获取成功，格式:', qrcodeData.startsWith('data:image/') ? 'base64' : 'URL');

      // 3. 处理图片资源
      console.log('开始处理图片资源...');
      let avatarPath = "";
      let qrcodePath = "";

      // 处理头像
      if (avatar) {
        try {
          avatarPath = await this.downloadImage(avatar);
          console.log('头像处理成功');
        } catch (error) {
          console.warn('头像处理失败，使用默认样式:', error);
        }
      }

      // 处理二维码
      try {
        if (qrcodeData.startsWith('data:image/')) {
          qrcodePath = await this.processBase64Image(qrcodeData);
          console.log('二维码(base64)处理成功');
        } else {
          qrcodePath = await this.downloadImage(qrcodeData);
          console.log('二维码(URL)处理成功');
        }
      } catch (error) {
        console.error('二维码处理失败:', error);
        qrcodePath = ""; // 明确设为空
      }

      console.log('图片资源处理完成:', {
        avatar: avatarPath ? '成功' : '失败',
        qrcode: qrcodePath ? '成功' : '失败'
      });

      // 4. 获取canvas上下文
      console.log('获取canvas上下文...');
      const canvasId = "inviteCanvas";
      const canvasWidth = 300;
      const canvasHeight = 450;

      console.log('重新创建canvas上下文...');
      let ctx: any = wx.createCanvasContext(canvasId, this);
      console.log('wx.createCanvasContext调用完成，ctx:', ctx);

      if (!ctx) {
        throw new Error("无法创建canvas上下文");
      }

      // 检查canvas上下文的方法
      console.log('canvas上下文方法检查:');
      console.log('- draw方法存在:', typeof ctx.draw === 'function');
      console.log('- setFillStyle方法存在:', typeof ctx.setFillStyle === 'function');
      console.log('- fillRect方法存在:', typeof ctx.fillRect === 'function');

      // 确保canvas完全初始化
      console.log('等待canvas初始化...');
      await new Promise(resolve => setTimeout(resolve, 300));
      console.log('canvas上下文准备完成，开始绘制...');

      // 测试canvas是否可用
      console.log('执行canvas可用性测试...');
      try {
        ctx.setFillStyle('#ffffff');
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        ctx.setFillStyle('#ff0000');
        ctx.fillRect(0, 0, 50, 50);
        console.log('基础绘制测试完成');
      } catch (testError) {
        console.error('基础绘制测试失败:', testError);
        throw new Error('canvas基础功能不可用');
      }

      // 清空原有绘制，改为：只绘制 poster 作为背景，并在左下角绘制 qrcodeData
      console.log('开始使用 poster 作为背景并在左下角绘制二维码...');
      try {
        // 直接使用项目内静态路径（根目录）并通过 wx.getImageInfo 获取可用本地路径
        let posterPath = '';
        try {
          const info: any = await new Promise((resolve, reject) =>
            wx.getImageInfo({
          src: '/assets/images/poster.jpg',
              success: resolve,
              fail: reject,
            })
          );
          // 打印并使用返回的本地路径（info.path 或 info.src）
          posterPath = info.path || info.src || '/assets/images/poster.jpg';
          if (
            typeof posterPath === 'string' &&
            !posterPath.startsWith('/') &&
            !posterPath.startsWith('wxfile://') &&
            !/^https?:\/\//.test(posterPath)
          ) {
            posterPath = '/assets/images/poster.jpg';
          }
          console.log('poster 本地信息:', info);
          console.log('使用 poster 路径:', posterPath);
        } catch (e) {
          console.warn('直接获取 poster 本地信息失败，回退使用静态路径，错误:', e);
          posterPath = '/assets/images/poster.jpg';
        }

        // 用白色清空画布
        ctx.setFillStyle('#ffffff');
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);

        // 绘制 poster 背景（拉伸铺满）
        try {
          ctx.drawImage(posterPath, 0, 0, canvasWidth, canvasHeight);
          console.log('poster 绘制指令已下发:', posterPath);
        } catch (bgErr) {
          console.warn('poster 绘制出错，使用背景色代替:', bgErr);
          ctx.setFillStyle('#f7f3ea');
          ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        }

        // 获取并处理二维码（后端返回 qrcodeData）
        console.log('处理后端返回的 qrcodeData...');
        let qrPath = "";
        try {
          if (qrcodeData && qrcodeData.startsWith('data:image/')) {
            qrPath = await this.processBase64Image(qrcodeData);
            console.log('二维码(base64)处理成功，路径:', qrPath);
          } else if (qrcodeData) {
            qrPath = await this.downloadImage(qrcodeData);
            console.log('二维码(URL)处理成功，路径:', qrPath);
          } else {
            console.warn('没有 qrcodeData，跳过二维码绘制');
          }
        } catch (qrErr) {
          console.error('二维码处理失败:', qrErr);
          uiStore.hideLoading();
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
            ctx.setStrokeStyle('#ffffff');
            ctx.setLineWidth(4);
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 2, 0, Math.PI * 2);
            ctx.stroke();

            // 绘制细灰色外线（可选）
            ctx.setStrokeStyle('#e0e0e0');
            ctx.setLineWidth(1);
            ctx.beginPath();
            ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2);
            ctx.stroke();

            console.log('二维码圆形绘制指令已下发:', qrPath, qx, qy, qSize);
          } catch (drawQrErr) {
            console.error('二维码绘制失败:', drawQrErr);
          }
        }
      } catch (err) {
        console.error('使用 poster 作为背景并绘制二维码时出错:', err);
      }

      // 5. 执行绘制并导出图片
      console.log('开始绘制canvas...');

      console.log('调用ctx.draw...');
      try {
        ctx.draw(false, () => {
          console.log('=== ctx.draw callback 执行成功 ===');
          console.log('canvas绘制完成，开始导出图片...');

          // 短暂延迟后导出
          setTimeout(() => {
          console.log('调用wx.canvasToTempFilePath...');

          // 直接使用canvasId导出图片
          console.log('使用canvasId导出图片...');
          wx.canvasToTempFilePath({
            canvasId: canvasId,
            success: (res: any) => {
              console.log('=== 图片导出成功 ===');
              console.log('图片路径:', res.tempFilePath);
              if (skipPreview && !fromModal) {
                // 保存路径并标记已生成，供页面切换按钮使用；pendingShareModal 用于在 complete 后显示分享弹窗
                that.setData({ posterTempPath: res.tempFilePath, pendingShareModal: true, isPosterGenerated: true });
              } else {
                that.setData({ posterTempPath: res.tempFilePath, isPosterGenerated: true });
              }

              if (!skipPreview) {
                try {
                  wx.previewImage({ urls: [res.tempFilePath] });
                } catch (previewErr) {
                  console.warn('previewImage failed', previewErr);
                }
              }

              wx.showToast({ title: "名片生成成功", icon: "success" });
            },
            fail: (err: any) => {
              console.error('=== 图片导出失败 ===');
              console.error('错误详情:', err);
              console.log('错误字符串:', JSON.stringify(err));

              // 如果失败，显示海报预览（即使没有生成图片）
              console.log('尝试显示预览，即使导出失败');
              that.setData({ posterTempPath: 'preview' }); // 临时设置一个值来触发预览
              wx.showToast({ title: "预览模式：海报内容已绘制", icon: "none" });
            },
            complete: () => {
              console.log('wx.canvasToTempFilePath complete');
              uiStore.hideLoading();
              // 若设置了 pendingShareModal（skipPreview 情况），在 loading 隐藏后显示分享弹窗
              try {
                if ((that as any).data && (that as any).data.pendingShareModal) {
                  that.setData({ fullShareModal: true, pendingShareModal: false });
                }
              } catch (e) {
                console.warn('显示分享弹窗失败', e);
              }
            }
          }, that);
        }, 200); // 200ms延迟确保绘制完成
        });
        console.log('ctx.draw调用完成');
      } catch (drawError) {
        console.error('ctx.draw调用失败:', drawError);
        wx.showToast({ title: "绘制失败", icon: "none" });
        return;
      }

      console.log('=== 海报生成流程完成 ===');
    } catch (error) {
      console.error('海报生成失败:', error);
      wx.showToast({ title: "生成失败", icon: "none" });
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
      isGeneratedInModal: false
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
        isGeneratedInModal: true
      });
      wx.showToast({ title: "海报生成成功", icon: "success" });
    } catch (error) {
      console.error('生成海报失败:', error);
      // 生成失败时重新打开弹窗（不改变状态）
      this.setData({ showGeneratePosterModal: true });
      wx.showToast({ title: "生成失败，请重试", icon: "none" });
    }
  },

  // 点击预览图保存到相册
  async onSavePoster() {
    const path = this.data.posterTempPath;
    if (!path) {
      wx.showToast({ title: "请先生成海报", icon: "none" });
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
      wx.showToast({ title: "已保存到相册", icon: "success" });
      // 保存成功后关闭预览
      this.setData({ posterTempPath: "" });
    } catch (error) {
      wx.showToast({ title: "保存失败", icon: "none" });
    }
  },
  /**
   * 查看已发放奖励的详情或跳转到相关页面（优惠券/积分等）
   */
  onRewardAction(e: any) {
    const idx = e.currentTarget.dataset.index;
    const item = this.data.rewardList && this.data.rewardList[idx];
    if (!item) {
      wx.showToast({ title: "奖励不存在", icon: "none" });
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


