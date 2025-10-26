/**
 * 静态资源相关API服务
 * 基于API文档: RESOURCES_MINIPROGRAM_API.md
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 资源分类接口类型定义
export interface ResourceCategory {
  code: string;
  name: string;
  description: string;
  groups: ResourceGroup[];
  isActive: number;
  isDeleted: number;
}

export interface ResourceGroup {
  groupNumber: number;
  name: string;
  description: string;
  resources: StaticResource[];
  isActive: number;
  isDeleted: number;
}

// 静态资源接口类型定义
export interface StaticResource {
  id: number;
  name: string;
  description: string;
  fileUrl: string;
  width: number;
  height: number;
  sortOrder: number;
  linkUrl: string;
  linkTitle: string;
  tags: string[];
  isActive: number;
  isDeleted: number;
}

// API响应类型
export interface CategoryListResponse {
  list: ResourceCategory[];
  total: number;
  page: number;
  pageSize: number;
}

export interface CategoryResourceResponse {
  categoryId: number;
  categoryCode: string;
  categoryName: string;
  groupId: number;
  groupNumber: number;
  groupName: string;
  description: string;
  resources: StaticResource[];
}

export interface ResourceListParams {
  search?: string;
  ordering?: string;
}

class ResourcesApi {
  /**
   * 获取所有静态资源分类
   */
  public async getResourceCategories(params?: { ordering?: string }): Promise<ApiResponse<CategoryListResponse>> {
    return request.get<CategoryListResponse>('/resources/miniprogram/categories/', params, {
      useCache: true,
      cacheTime: 10 * 60 * 1000 // 10分钟缓存
    });
  }

  /**
   * 获取分类详情
   */
  public async getCategoryDetail(categoryId: number): Promise<ApiResponse<ResourceCategory>> {
    return request.get<ResourceCategory>(`/resources/miniprogram/categories/${categoryId}/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000 // 10分钟缓存
    });
  }

  /**
   * 获取分类下的所有分组
   */
  public async getCategoryGroups(categoryId: number): Promise<ApiResponse<ResourceGroup[]>> {
    return request.get<ResourceGroup[]>(`/resources/miniprogram/categories/${categoryId}/groups/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 获取指定分组的资源
   */
  public async getCategoryGroupResources(categoryId: number, groupNumber: number): Promise<ApiResponse<ResourceGroup>> {
    return request.get<ResourceGroup>(`/resources/miniprogram/categories/${categoryId}/group/${groupNumber}/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 获取所有资源
   */
  public async getAllResources(params?: ResourceListParams): Promise<ApiResponse<CategoryListResponse>> {
    return request.get<CategoryListResponse>('/resources/miniprogram/resources/', params, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 获取资源详情
   */
  public async getResourceDetail(resourceId: number): Promise<ApiResponse<StaticResource>> {
    return request.get<StaticResource>(`/resources/miniprogram/resources/${resourceId}/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000 // 10分钟缓存
    });
  }

  /**
   * 查看资源并记录统计
   */
  public async viewResource(resourceId: number): Promise<ApiResponse<StaticResource>> {
    return request.get<StaticResource>(`/resources/miniprogram/resources/${resourceId}/view/`);
  }

  /**
   * 按分类代码查询资源
   */
  public async getResourcesByCategory(categoryCode: string): Promise<ApiResponse<CategoryResourceResponse>> {
    return request.get<CategoryResourceResponse>(`/resources/miniprogram/category/${categoryCode}/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 按分类代码+组号查询资源 ⭐ (最常用的接口)
   */
  public async getResourcesByCategoryAndGroup(categoryCode: string, groupNumber: number): Promise<ApiResponse<CategoryResourceResponse>> {
    return request.get<CategoryResourceResponse>(`/resources/miniprogram/category/${categoryCode}/group/${groupNumber}/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 获取推荐资源
   */
  public async getFeaturedResources(): Promise<ApiResponse<StaticResource[]>> {
    return request.get<StaticResource[]>('/resources/miniprogram/featured/', undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  // ========== 常用场景的便捷方法 ==========

  /**
   * 获取首页轮播图
   */
  public async getHomeBanners(groupNumber: number = 1): Promise<ApiResponse<CategoryResourceResponse>> {
    return this.getResourcesByCategoryAndGroup('carousel', groupNumber);
  }

  /**
   * 获取TabBar图标
   */
  public async getTabBarIcons(groupNumber: number = 1): Promise<ApiResponse<CategoryResourceResponse>> {
    return this.getResourcesByCategoryAndGroup('icon', groupNumber);
  }

  /**
   * 获取页面背景图
   * @param pageType 页面类型: 'home'(1) | 'activity'(2) | 'profile'(3)
   */
  public async getPageBackground(pageType: 'home' | 'activity' | 'profile'): Promise<ApiResponse<CategoryResourceResponse>> {
    const groupMap = {
      home: 1,
      activity: 2,
      profile: 3,
    };
    const groupNumber = groupMap[pageType];
    return this.getResourcesByCategoryAndGroup('background', groupNumber);
  }

  /**
   * 获取横幅图片
   */
  public async getBanners(groupNumber: number = 1): Promise<ApiResponse<CategoryResourceResponse>> {
    return this.getResourcesByCategoryAndGroup('banner', groupNumber);
  }

  /**
   * 获取装饰图片
   */
  public async getDecorations(groupNumber: number = 1): Promise<ApiResponse<CategoryResourceResponse>> {
    return this.getResourcesByCategoryAndGroup('decoration', groupNumber);
  }

  /**
   * 批量获取多个分类的资源（并行请求）
   */
  public async getBatchResources(requests: Array<{ categoryCode: string; groupNumber: number }>): Promise<{ [key: string]: CategoryResourceResponse | null }> {
    const promises = requests.map(req => 
      this.getResourcesByCategoryAndGroup(req.categoryCode, req.groupNumber)
        .then(response => ({ 
          key: `${req.categoryCode}_${req.groupNumber}`, 
          data: response.success ? response.data : null 
        }))
        .catch(() => ({ 
          key: `${req.categoryCode}_${req.groupNumber}`, 
          data: null 
        }))
    );

    const results = await Promise.all(promises);
    const batchResult: { [key: string]: CategoryResourceResponse | null } = {};
    
    results.forEach(result => {
      batchResult[result.key] = result.data;
    });

    return batchResult;
  }
}

// 导出单例实例
export const resourcesApi = new ResourcesApi();
export default resourcesApi;