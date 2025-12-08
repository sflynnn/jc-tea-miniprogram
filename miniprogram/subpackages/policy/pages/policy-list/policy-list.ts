// 协议说明列表页面
import { PolicyApi } from '../../../../services/api/policies';
import type { ApiResponse } from '../../../../types/api';
import type { PolicyListResponse, PolicyListItem } from '../../../../services/api/policies';
import { appStore } from '../../../../store/app';

Page({
  data: {
    loading: true,
    errorMessage: '',
    policyList: [] as PolicyListItem[],
  },

  onLoad() {
    this.loadPolicyList();
  },

  // 加载协议列表
  async loadPolicyList() {
    try {
      this.setData({
        loading: true,
        errorMessage: ''
      });

      const response: ApiResponse<PolicyListResponse> = await PolicyApi.getPolicyList('all');
      
      if (!response.success || !response.data) {
        throw new Error(response.message || '获取协议列表失败');
      }

      
      // 根据新的API返回结构，协议列表在data.policies中
      const policyList = response.data.policies || [];
      
      // 只显示激活的协议 (isActive = 1)
      const activePolicies = policyList.filter(policy => policy.isActive === 1);

      this.setData({
        policyList: activePolicies,
        loading: false
      });

    } catch (error: any) {
      console.error('加载协议列表失败:', error);
      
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

  // 点击协议项
  onPolicyTap(e: any) {
    const { id, title, type } = e.currentTarget.dataset;
    if (!id) {
      console.error('协议ID缺失');
      return;
    }

    
    // 跳转到协议详情页面
    wx.navigateTo({
      url: `/subpackages/policy/pages/policy-detail/policy-detail?id=${id}&type=${type || 'policy'}&title=${encodeURIComponent(title || '协议详情')}`
    });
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
    // 设置我的页面需要刷新的标记
    appStore.setPageRefreshFlag('userProfile', true);
    
    // 返回到"我的"tab页
    wx.switchTab({
      url: '/pages/userProfile/userProfile'
    });
  },

  // 重试加载
  onRetry() {
    this.loadPolicyList();
  },

  // 分享配置
  onShareAppMessage() {
    return {
      title: '协议说明',
      path: '/subpackages/policy/pages/policy-list/policy-list'
    };
  }
});
