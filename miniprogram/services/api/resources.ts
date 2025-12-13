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
  public async getResourceCategories(params?: {
    ordering?: string;
  }): Promise<ApiResponse<CategoryListResponse>> {
    return request.get<CategoryListResponse>("/resources/miniprogram/categories/", params, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 获取分类详情
   */
  public async getCategoryDetail(categoryId: number): Promise<ApiResponse<ResourceCategory>> {
    return request.get<ResourceCategory>(
      `/resources/miniprogram/categories/${categoryId}/`,
      undefined,
      {
        useCache: true,
        cacheTime: 10 * 60 * 1000, // 10分钟缓存
      }
    );
  }

  /**
   * 获取分类下的所有分组
   */
  public async getCategoryGroups(categoryId: number): Promise<ApiResponse<ResourceGroup[]>> {
    return request.get<ResourceGroup[]>(
      `/resources/miniprogram/categories/${categoryId}/groups/`,
      undefined,
      {
        useCache: true,
        cacheTime: 5 * 60 * 1000, // 5分钟缓存
      }
    );
  }

  // ========== 以下方法已移除，统一使用 getResourceCategories 获取资源 ==========
  // 已移除的接口：
  // - getCategoryGroupResources
  // - getAllResources
  // - getResourceDetail
  // - viewResource
  // - getResourcesByCategory
  // - getResourcesByCategoryAndGroup
  // - getFeaturedResources
  // - getHomeBanners
  // - getTabBarIcons
  // - getPageBackground
  // - getBanners
  // - getDecorations
  // - getBatchResources
}

// 导出单例实例
export const resourcesApi = new ResourcesApi();
export default resourcesApi;
