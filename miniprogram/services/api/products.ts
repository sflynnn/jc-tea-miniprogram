/**
 * 商品相关API服务
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// 商品接口类型定义
export interface HotProduct {
  id: string;
  name: string;
  price: string;
  originalPrice?: string;
  image: string;
  description?: string;
  category: string;
  stock: number;
  sales: number;
  rating: number;
  isHot: boolean;
  isNew: boolean;
  isOnSale: boolean;
}

export interface ProductListParams {
  page?: number;
  pageSize?: number;
  category?: string;
  sortBy?: 'price' | 'sales' | 'rating' | 'created_at';
  sortOrder?: 'asc' | 'desc';
}

export interface ProductListResponse {
  products: HotProduct[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

class ProductsApi {
  /**
   * 获取热卖商品列表
   */
  public async getHotProducts(params?: ProductListParams): Promise<ApiResponse<ProductListResponse>> {
    // 模拟API数据
    return new Promise((resolve) => {
      setTimeout(() => {
        const mockData: ProductListResponse = {
          products: [
            {
              id: '1',
              name: '山巅·纪念版',
              price: '69.9',
              originalPrice: '89.9',
              image: '/assets/images/tea-product-1-712137.png',
              description: '精选高山茶叶，口感醇厚，回味悠长',
              category: 'premium',
              stock: 50,
              sales: 1280,
              rating: 4.8,
              isHot: true,
              isNew: false,
              isOnSale: true
            },
            {
              id: '2',
              name: '烟陈香韵',
              price: '139.9',
              originalPrice: '159.9',
              image: '/assets/images/tea-product-2-7b386b.png',
              description: '陈年普洱，香气浓郁，茶汤红润',
              category: 'premium',
              stock: 30,
              sales: 856,
              rating: 4.9,
              isHot: true,
              isNew: false,
              isOnSale: false
            },
            {
              id: '3',
              name: '武山易高',
              price: '72.3',
              originalPrice: '88.0',
              image: '/assets/images/tea-product-3-66d486.png',
              description: '武夷山岩茶，韵味独特，岩骨花香',
              category: 'rock-tea',
              stock: 45,
              sales: 967,
              rating: 4.7,
              isHot: false,
              isNew: true,
              isOnSale: true
            },
            {
              id: '4',
              name: '武夷肉桂',
              price: '69.9',
              originalPrice: '79.9',
              image: '/assets/images/tea-product-4-32c607.png',
              description: '正宗武夷肉桂，桂皮香浓，回甘持久',
              category: 'rock-tea',
              stock: 60,
              sales: 1156,
              rating: 4.6,
              isHot: false,
              isNew: false,
              isOnSale: true
            },
            {
              id: '5',
              name: '铁观音·清香型',
              price: '88.8',
              originalPrice: '108.0',
              image: '/assets/images/tea-product-3-66d486.png',
              description: '安溪铁观音，清香淡雅，兰花香明显',
              category: 'oolong',
              stock: 35,
              sales: 723,
              rating: 4.8,
              isHot: false,
              isNew: true,
              isOnSale: false
            },
            {
              id: '6',
              name: '大红袍·特级',
              price: '168.0',
              originalPrice: '198.0',
              image: '/assets/images/tea-product-4-32c607.png',
              description: '武夷山大红袍，岩韵浓郁，茶中之王',
              category: 'rock-tea',
              stock: 20,
              sales: 445,
              rating: 4.9,
              isHot: true,
              isNew: false,
              isOnSale: false
            }
          ],
          total: 6,
          page: params?.page || 1,
          pageSize: params?.pageSize || 10,
          totalPages: 1
        };

        const response: ApiResponse<ProductListResponse> = {
          success: true,
          code: "0000",
          message: "获取成功",
          data: mockData
        };

        resolve(response);
      }, 500); // 模拟网络延迟
    });
  }

  /**
   * 获取商品详情
   */
  public async getProductDetail(productId: string): Promise<ApiResponse<HotProduct>> {
    return request.get<HotProduct>(`/products/${productId}`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000 // 5分钟缓存
    });
  }

  /**
   * 搜索商品
   */
  public async searchProducts(keyword: string, params?: ProductListParams): Promise<ApiResponse<ProductListResponse>> {
    return request.get<ProductListResponse>('/products/search', {
      keyword,
      ...params
    }, {
      useCache: true,
      cacheTime: 2 * 60 * 1000 // 2分钟缓存
    });
  }

  /**
   * 获取商品分类
   */
  public async getProductCategories(): Promise<ApiResponse<any[]>> {
    return request.get<any[]>('/products/categories', undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000 // 10分钟缓存
    });
  }
}

// 导出单例实例
export const productsApi = new ProductsApi();
export default productsApi;
