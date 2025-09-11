// 登录引导弹窗组件
import { PolicyApi } from '../../services/api/policies';
import type { ApiResponse } from '../../types/api';
import type { PolicyDetailResponse, PolicyListResponse } from '../../services/api/policies';

Component({
  properties: {
    // 控制弹窗显示/隐藏
    visible: {
      type: Boolean,
      value: false
    }
  },

  data: {
    agreedToTerms: false, // 是否同意协议
    showAgreementModal: false, // 是否显示协议确认弹窗
    showPolicyModal: false, // 是否显示协议详情弹窗
    policyLoading: false, // 协议详情加载状态
    policyErrorMessage: '', // 协议加载错误信息
    currentPolicy: {} as PolicyDetailResponse, // 当前查看的协议详情
    currentPolicyId: 0, // 当前协议ID
    policyList: [] as any[], // 协议列表
    policyListLoading: true, // 协议列表加载状态
  },

  lifetimes: {
    attached() {
      // 组件实例进入页面节点树时
      this.loadPolicyList();
    },
  },

  methods: {
    // 加载协议列表
    async loadPolicyList() {
      this.setData({
        policyListLoading: true
      });

      try {
        console.log('开始加载协议列表');
        const response: ApiResponse<PolicyListResponse> = await PolicyApi.getPolicyList();
        
        if (!response.success || !response.data) {
          throw new Error(response.message || '获取协议列表失败');
        }

        console.log('协议列表加载成功:', response.data);
        
        // 根据实际API返回结构，协议列表在data.list中
        const policyList = response.data.list || [];
        console.log('从data.list获取到协议数据，总数:', policyList.length);
        console.log('分页信息 - 页码:', response.data.page, '每页大小:', response.data.pageSize, '总数:', response.data.total);
        
        // 只显示激活的协议
        const activePolicies = policyList.filter((policy: any) => policy.isActive === 1);
        console.log('过滤后的激活协议数量:', activePolicies.length);
        
        this.setData({
          policyList: activePolicies,
          policyListLoading: false
        });

      } catch (error: any) {
        console.error('加载协议列表失败:', error);
        this.setData({
          policyList: [],
          policyListLoading: false,
          policyErrorMessage: error?.message || '加载协议列表失败'
        });
        wx.showToast({
          title: '加载协议列表失败',
          icon: 'none'
        });
      }
    },
    // 关闭弹窗
    onClose() {
      this.triggerEvent('close');
    },

    // 点击遮罩层关闭
    onOverlayTap() {
      this.onClose();
    },

    // 点击弹窗内容，阻止冒泡
    onModalTap() {
      // 阻止事件冒泡，防止点击弹窗内容时关闭
    },

    // 阻止滚动穿透
    preventMove() {
      return false;
    },

    // 处理登录按钮点击（未同意协议时）
    onLoginButtonTap() {
      console.log('用户点击登录按钮，但未同意协议');
      
      // 立即显示协议确认弹窗
      this.setData({
        showAgreementModal: true
      });
    },

    // 处理手机号授权结果（已同意协议时）
    async onGetPhoneNumber(e: any) {
      console.log('登录引导组件收到手机号授权事件:', e);
      
      if (!e || !e.detail) {
        console.error('手机号授权事件格式错误:', e);
        wx.showToast({
          title: '授权数据获取失败',
          icon: 'none'
        });
        return;
      }

      if (e.detail.errMsg !== "getPhoneNumber:ok") {
        console.log('手机号授权失败:', e.detail.errMsg);
        wx.showToast({
          title: '需要手机号授权',
          icon: 'none'
        });
        return;
      }

      console.log('手机号授权成功，触发登录事件');
      // 触发登录事件，让父组件处理登录逻辑
      this.triggerEvent('login', {
        phoneAuthData: e.detail
      });
    },

    // 切换协议同意状态
    toggleAgreement() {
      this.setData({
        agreedToTerms: !this.data.agreedToTerms
      });
    },

    // 通用协议点击处理
    onPolicyTap(e: any) {
      const { id, title } = e.currentTarget.dataset;
      if (!id || !title) {
        console.error('协议点击事件缺少必要参数:', e.currentTarget.dataset);
        return;
      }
      
      console.log('查看协议:', title, 'ID:', id);
      this.showPolicyDetail(Number(id), title);
    },

    // 查看用户协议（兼容旧方法）
    onUserAgreementTap() {
      const userAgreement = this.data.policyList.find(p => p.policyType === 'user_agreement' || p.policyType === 'user');
      if (userAgreement) {
        this.showPolicyDetail(userAgreement.id, userAgreement.title);
      } else {
        this.showPolicyDetail(1, '敬昌号用户协议');
      }
    },

    // 查看隐私政策（兼容旧方法）
    onPrivacyPolicyTap() {
      const privacyPolicy = this.data.policyList.find(p => p.policyType === 'privacy' || p.policyType === 'privacy_policy');
      if (privacyPolicy) {
        this.showPolicyDetail(privacyPolicy.id, privacyPolicy.title);
      } else {
        this.showPolicyDetail(2, '敬昌号隐私权政策');
      }
    },

    // 协议确认弹窗相关方法
    onAgreementOverlayTap() {
      // 点击遮罩层不关闭，用户必须选择同意或不同意
    },

    onAgreementModalTap() {
      // 阻止事件冒泡
    },

    // 用户选择不同意
    onDisagree() {
      this.setData({
        showAgreementModal: false,
        agreedToTerms: false
      });
    },

    // 用户选择同意
    onAgree() {
      this.setData({
        showAgreementModal: false,
        agreedToTerms: true
      });
      
      console.log('用户同意协议');
    },

    // 用户同意协议并直接登录
    onAgreeAndLogin(e: any) {
      console.log('用户同意协议并进行登录授权:', e);
      
      // 先设置同意状态
      this.setData({
        showAgreementModal: false,
        agreedToTerms: true
      });
      
      // 然后处理手机号授权
      if (!e || !e.detail) {
        console.error('手机号授权事件格式错误:', e);
        wx.showToast({
          title: '授权数据获取失败',
          icon: 'none'
        });
        return;
      }

      if (e.detail.errMsg !== "getPhoneNumber:ok") {
        console.log('手机号授权失败:', e.detail.errMsg);
        wx.showToast({
          title: '需要手机号授权',
          icon: 'none'
        });
        return;
      }

      console.log('手机号授权成功，触发登录事件');
      // 触发登录事件，让父组件处理登录逻辑
      this.triggerEvent('login', {
        phoneAuthData: e.detail
      });
    },

    // 显示协议详情弹窗
    async showPolicyDetail(policyId: number, title: string) {
      this.setData({
        showPolicyModal: true,
        currentPolicyId: policyId,
        policyLoading: true,
        policyErrorMessage: '',
        currentPolicy: { title } as PolicyDetailResponse
      });

      try {
        console.log('加载协议详情，ID:', policyId);
        const response: ApiResponse<PolicyDetailResponse> = await PolicyApi.getPolicyDetail(policyId);
        
        if (!response.success || !response.data) {
          throw new Error(response.message || '获取协议详情失败');
        }

        console.log('协议详情加载成功:', response.data);

        // 格式化日期
        const policyDetail = {
          ...response.data,
          effectiveDate: this.formatDate(response.data.effectiveDate),
          lastUpdated: this.formatDate(response.data.lastUpdated)
        };

        this.setData({
          currentPolicy: policyDetail,
          policyLoading: false
        });

      } catch (error: any) {
        console.error('加载协议详情失败:', error);
        this.setData({
          policyLoading: false,
          policyErrorMessage: error?.message || '加载协议详情失败'
        });
        wx.showToast({
          title: '加载协议详情失败',
          icon: 'none'
        });
      }
    },

    // 关闭协议详情弹窗
    closePolicyModal() {
      this.setData({
        showPolicyModal: false,
        currentPolicy: {} as PolicyDetailResponse,
        currentPolicyId: 0,
        policyErrorMessage: ''
      });
    },

    // 协议详情弹窗相关事件
    onPolicyOverlayTap() {
      this.closePolicyModal();
    },

    onPolicyModalTap() {
      // 阻止事件冒泡
    },

    // 重新加载协议
    retryLoadPolicy() {
      if (this.data.currentPolicyId) {
        const title = this.data.currentPolicy.title || '协议详情';
        this.showPolicyDetail(this.data.currentPolicyId, title);
      }
    },

    // 移除模拟协议数据生成，改为错误提示与重试

    // 格式化日期
    formatDate(dateString: string): string {
      if (!dateString) return '';
      
      try {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        
        return `${year}-${month}-${day}`;
      } catch (error) {
        console.error('日期格式化失败:', error);
        return dateString;
      }
    },

    // 兼容旧的隐私政策方法
    onPrivacyTap() {
      this.showPolicyDetail(2, '敬昌号隐私权政策');
    }
  }
});
