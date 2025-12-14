/**
 * 店铺相关API服务
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 店铺接口类型定义
export interface NearbyStore {
  id: string;
  name: string;
  address: string;
  hours: string;
  phone: string;
  image: string;
  description?: string;
  latitude: number;
  longitude: number;
  distance: number; // 距离(米)
  rating: number;
  reviewCount: number;
  services: string[]; // 服务项目
  isOpen: boolean;
  businessStatus: "open" | "closed" | "busy";
}

export interface StoreListParams {
  latitude?: number;
  longitude?: number;
  radius?: number; // 搜索半径(米)
  page?: number;
  pageSize?: number;
  sortBy?: "distance" | "rating" | "reviewCount";
}

export interface StoreListResponse {
  stores: NearbyStore[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

class StoresApi {
  /**
   * 获取附近的店铺列表
   */
  public async getNearbyStores(params?: StoreListParams): Promise<ApiResponse<StoreListResponse>> {
    // 模拟API数据
    return new Promise((resolve) => {
      setTimeout(() => {
        const mockData: StoreListResponse = {
          stores: [
            {
              id: "1",
              name: "空竹茶室·西湖店",
              address: "西湖区青竹路189号",
              hours: "11:00-18:00",
              phone: "0571-88888888",
              image: "/assets/images/store-image.png",
              description: "环境优雅的茶室，提供专业茶艺服务和精品茶叶品鉴",
              latitude: 30.2741,
              longitude: 120.1551,
              distance: 280,
              rating: 4.8,
              reviewCount: 156,
              services: ["茶艺表演", "包厢服务", "茶叶品鉴", "商务接待"],
              isOpen: true,
              businessStatus: "open",
            },
            {
              id: "2",
              name: "空竹茶室·湖滨店",
              address: "上城区湖滨路88号",
              hours: "10:00-22:00",
              phone: "0571-87777777",
              image: "/assets/images/store-image.png",
              description: "湖滨商圈核心位置，24小时营业，提供全天候茶饮服务",
              latitude: 30.2635,
              longitude: 120.1619,
              distance: 450,
              rating: 4.6,
              reviewCount: 203,
              services: ["24小时营业", "外卖配送", "会议室", "WiFi"],
              isOpen: true,
              businessStatus: "busy",
            },
            {
              id: "3",
              name: "空竹茶室·文三店",
              address: "西湖区文三路128号",
              hours: "09:00-21:00",
              phone: "0571-86666666",
              image: "/assets/images/store-image.png",
              description: "科技园区旗舰店，现代化装修，适合商务洽谈",
              latitude: 30.2792,
              longitude: 120.1314,
              distance: 680,
              rating: 4.7,
              reviewCount: 89,
              services: ["商务洽谈", "会议室", "停车场", "茶叶零售"],
              isOpen: true,
              businessStatus: "open",
            },
            {
              id: "4",
              name: "空竹茶室·钱江店",
              address: "江干区钱江路366号",
              hours: "11:00-20:00",
              phone: "0571-85555555",
              image: "/assets/images/store-image.png",
              description: "钱江新城CBD店，江景茶室，环境优美",
              latitude: 30.2433,
              longitude: 120.2103,
              distance: 1200,
              rating: 4.9,
              reviewCount: 267,
              services: ["江景包厢", "茶艺培训", "私人定制", "活动策划"],
              isOpen: false,
              businessStatus: "closed",
            },
            {
              id: "5",
              name: "空竹茶室·萧山店",
              address: "萧山区市心路158号",
              hours: "10:00-21:30",
              phone: "0571-84444444",
              image: "/assets/images/store-image.png",
              description: "萧山区最大的茶文化体验中心，集品茶、购茶、学茶于一体",
              latitude: 30.1851,
              longitude: 120.2642,
              distance: 1850,
              rating: 4.5,
              reviewCount: 134,
              services: ["茶文化体验", "茶艺课程", "团体接待", "茶叶批发"],
              isOpen: true,
              businessStatus: "open",
            },
          ],
          total: 5,
          page: params?.page || 1,
          pageSize: params?.pageSize || 10,
          totalPages: 1,
        };

        const response: ApiResponse<StoreListResponse> = {
          success: true,
          code: "0000",
          message: "获取成功",
          data: mockData,
        };

        resolve(response);
      }, 600); // 模拟网络延迟
    });
  }

  /**
   * 获取店铺详情
   */
  public async getStoreDetail(storeId: string): Promise<ApiResponse<NearbyStore>> {
    return request.get<NearbyStore>(`/stores/${storeId}`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
    });
  }

  /**
   * 搜索店铺
   */
  public async searchStores(
    keyword: string,
    params?: StoreListParams
  ): Promise<ApiResponse<StoreListResponse>> {
    return request.get<StoreListResponse>(
      "/stores/search",
      {
        keyword,
        ...params,
      },
      {
        useCache: true,
        cacheTime: 2 * 60 * 1000, // 2分钟缓存
      }
    );
  }

  /**
   * 获取店铺营业状态
   */
  public async getStoreStatus(
    storeId: string
  ): Promise<ApiResponse<{ isOpen: boolean; businessStatus: string }>> {
    return request.get<{ isOpen: boolean; businessStatus: string }>(
      `/stores/${storeId}/status`,
      undefined,
      {
        useCache: false, // 实时数据不缓存
      }
    );
  }

  /**
   * 预约茶室
   */
  public async bookTeaRoom(
    storeId: string,
    bookingData: {
      date: string;
      time: string;
      guestCount: number;
      contactName: string;
      contactPhone: string;
      note?: string;
    }
  ): Promise<ApiResponse<{ bookingId: string }>> {
    return request.post<{ bookingId: string }>(`/stores/${storeId}/bookings`, bookingData);
  }
}

// 导出单例实例
export const storesApi = new StoresApi();
export default storesApi;
