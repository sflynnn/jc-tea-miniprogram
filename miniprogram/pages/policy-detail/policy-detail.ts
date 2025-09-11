// 协议详情页面
import { PolicyApi } from '../../services/api/policies';
import type { ApiResponse } from '../../types/api';
import type { PolicyDetailResponse } from '../../services/api/policies';

Page({
  data: {
    loading: true,
    errorMessage: '',
    policyDetail: {} as PolicyDetailResponse,
    policyId: 0,
    policyType: '', // user | privacy
  },

  onLoad(options: any) {
    console.log('协议详情页面加载参数:', options);
    
    const policyId = parseInt(options.id || '0');
    const policyType = options.type || '';
    const title = options.title ? decodeURIComponent(options.title) : '';
    
    if (!policyId) {
      this.setData({
        loading: false,
        errorMessage: '协议ID参数错误'
      });
      return;
    }

    this.setData({
      policyId,
      policyType,
      policyDetail: { title } as PolicyDetailResponse
    });

    // 加载协议详情
    this.loadPolicyDetail();
  },

  onReady() {
    // 设置导航栏标题
    const titleMap: { [key: string]: string } = {
      user: '用户协议',
      privacy: '隐私权政策',
      user_agreement: '用户协议',
      privacy_policy: '隐私权政策'
    };
    
    const title = titleMap[this.data.policyType] || this.data.policyDetail.title || '协议详情';
    wx.setNavigationBarTitle({
      title
    });
  },

  // 加载协议详情
  async loadPolicyDetail() {
    try {
      this.setData({
        loading: true,
        errorMessage: ''
      });

      console.log('开始加载协议详情，ID:', this.data.policyId);
      
      const response: ApiResponse<PolicyDetailResponse> = await PolicyApi.getPolicyDetail(this.data.policyId);
      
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
        policyDetail,
        loading: false
      });

    } catch (error: any) {
      console.error('加载协议详情失败:', error);
      
      this.setData({
        loading: false,
        errorMessage: error.message || '网络错误，请重试'
      });

      wx.showToast({
        title: '加载失败',
        icon: 'none',
        duration: 2000
      });
    }
  },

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

  // 导航栏返回处理
  onNavigationBack() {
    console.log('协议详情页：点击返回按钮，准备返回到协议列表页');
    // 返回到上一层（协议列表页）
    wx.navigateBack({
      delta: 1
    });
    console.log('协议详情页：已执行 wx.navigateBack({ delta: 1 })');
  },

  // 分享配置
  onShareAppMessage() {
    return {
      title: this.data.policyDetail.title || '协议详情',
      path: `/pages/policy-detail/policy-detail?id=${this.data.policyId}&type=${this.data.policyType}`
    };
  }
});
