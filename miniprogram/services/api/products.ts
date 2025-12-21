/**
 * 商品相关API服务
 * 基于 PRODUCTS_MINIPROGRAM_API.md 文档实现
 */

import request from "../request";
import type { ApiResponse } from "../../types/api";

// ==================== 类型定义 ====================

// 茶叶类型枚举
export type TeaType = "green" | "black" | "oolong" | "white" | "yellow" | "dark";

// 采摘季节枚举
export type HarvestSeason = "spring" | "autumn";

// 包装方式枚举
export type PackagingType = "bag" | "can" | "box" | "gift" | "bulk";

// 图片类型枚举
export type ImageType = "main" | "detail" | "package" | "brewing";

// 属性类型枚举
export type AttributeType = "basic" | "quality" | "brewing" | "storage" | "certification";

// 品牌信息
export interface Brand {
  id: number;
  name: string;
  marketingTag?: string;
}

// 产地信息
export interface Origin {
  id: number;
  name: string;
  fullAddress: string;
  hasGeographicCertification: number; // 0或1
}

// 商品图片
export interface ProductImage {
  id: number;
  imageUrl: string;
  imageType: ImageType;
  isPrimary: number; // 0或1
  altText?: string;
}

// 商品规格
export interface ProductSpecification {
  id: number;
  specName: string;
  weight: string;
  packaging: PackagingType;
  packagingDisplay: string;
  displayName?: string; // 显示名称，如 "50g 袋装"
  salePrice: number;
  marketPrice: number;
  priceStatus: number;
  isDefault: number; // 0或1
  isActive: number; // 0或1
  discountRate?: number;
  sortOrder: number;
  currentStock?: number; // 当前库存
  availableStock?: number; // 可用库存
}

// 商品属性
export interface ProductAttribute {
  id: number;
  attributeName: string;
  attributeValue: string;
  attrType: AttributeType;
  sortOrder: number;
}

// 商品列表项
export interface Product {
  id: number;
  name: string;
  teaType: TeaType;
  teaTypeDisplay: string;
  brand: Brand;
  origin: Origin;
  harvestYear: number;
  harvestSeason: HarvestSeason;
  primaryImage: string | null;
  minPrice: number;
  maxPrice: number;
  totalStock: number;
  currentStock?: number;
  availableStock?: number;
  isFeatured: number; // 0或1
  isNew: number; // 0或1
  productCode: string;
  subtitle?: string;
  saleCount?: number;
  viewCount?: number;
  // 扩展字段：库存与可售规格数（后端新增）
  hasStock?: number; // 0/1 是否有可售规格
  availableSpecsCount?: number; // 可售规格数量
}

// 商品详情
export interface ProductDetail extends Product {
  description: string;
  brewingMethod: string;
  storageMethod: string;
  shelfLife: string;
  grade?: string;
  harvestSeasonDisplay: string;
  images: ProductImage[];
  specifications: ProductSpecification[];
  attributes: ProductAttribute[];
  createdAt: string;
}

// 分页响应
export interface PaginationResponse<T> {
  list: T[];
  total: number;
  page: number;
  pageSize: number;
}

// 商品列表请求参数
export interface ProductListParams {
  page?: number;
  pageSize?: number;
  teaType?: TeaType;
  brandId?: number;
  originId?: number;
  isFeatured?: number;
  isNew?: number;
  priceMin?: number;
  priceMax?: number;
  search?: string;
  ordering?: string;
}

// 商品搜索请求参数
export interface ProductSearchParams {
  keyword: string;
  teaType?: TeaType;
  brandId?: number;
  originId?: number;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  pageSize?: number;
}

// 筛选选项
export interface FilterOptions {
  teaTypes: Array<{ value: TeaType; label: string }>;
  brands: Array<{ id: number; name: string }>;
  origins: Array<{ id: number; name: string }>;
  priceRanges: Array<{ label: string; min: number; max: number }>;
  priceStats: {
    min_price: number;
    max_price: number;
  };
}

// 首页数据
export interface HomeData {
  banners: Product[];
  newProducts: Product[];
  hotProducts: Product[];
  teaTypeProducts: {
    [key in TeaType]?: {
      name: string;
      products: Product[];
    };
  };
}

// 按茶叶类型分组
export interface ProductsByTeaType {
  [key: string]: {
    count: number;
    tea_type_display: string;
    products: Product[];
  };
}

// ==================== API 服务类 ====================

class ProductsApi {
  private readonly BASE_PATH = "/products/app/products";

  /**
   * 1.1 获取商品列表
   * GET /api/miniprogram/products/
   */
  public async getProductList(
    params?: ProductListParams,
    requestOptions?: Record<string, any>
  ): Promise<ApiResponse<PaginationResponse<Product>>> {
    return request.get<PaginationResponse<Product>>(`${this.BASE_PATH}/`, params, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
      showLoading: false, // 不显示全局loading，商品列表页有自己的骨架屏和loadingMore状态
      ...(requestOptions || {}),
    });
  }

  /**
   * 1.2 获取商品详情
   * GET /api/miniprogram/products/{id}/
   */
  public async getProductDetail(productId: number): Promise<ApiResponse<ProductDetail>> {
    return request.get<ProductDetail>(`${this.BASE_PATH}/${productId}/`, undefined, {
      useCache: true,
      cacheTime: 3 * 60 * 1000, // 3分钟缓存
    });
  }

  /**
   * 1.3 获取推荐商品
   * GET /api/miniprogram/products/featured/
   */
  public async getFeaturedProducts(limit: number = 10): Promise<ApiResponse<Product[]>> {
    return request.get<Product[]>(`${this.BASE_PATH}/featured/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 1.4 获取新品推荐
   * GET /api/miniprogram/products/new_arrivals/
   */
  public async getNewArrivals(limit: number = 10): Promise<ApiResponse<Product[]>> {
    return request.get<Product[]>(`${this.BASE_PATH}/new_arrivals/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 1.5 获取热销商品
   * GET /api/miniprogram/products/hot_sales/
   */
  public async getHotSales(limit: number = 10): Promise<ApiResponse<Product[]>> {
    return request.get<Product[]>(`${this.BASE_PATH}/hot_sales/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 1.6 按茶叶类型分组
   * GET /api/miniprogram/products/by_tea_type/
   */
  public async getProductsByTeaType(): Promise<ApiResponse<ProductsByTeaType>> {
    return request.get<ProductsByTeaType>(`${this.BASE_PATH}/by_tea_type/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 1.7 获取首页数据（热销商品）
   * GET /api/miniprogram/products/hot_sales/
   * 返回热销商品列表
   */
  public async getHomeData(): Promise<ApiResponse<Product[]>> {
    return request.get<Product[]>(`${this.BASE_PATH}/hot_sales/`, undefined, {
      useCache: true,
      cacheTime: 5 * 60 * 1000, // 5分钟缓存
    });
  }

  /**
   * 1.8 获取相关商品
   * GET /api/miniprogram/products/{id}/related_products/
   */
  public async getRelatedProducts(productId: number): Promise<ApiResponse<Product[]>> {
    return request.get<Product[]>(`${this.BASE_PATH}/${productId}/related_products/`, undefined, {
      useCache: true,
      cacheTime: 10 * 60 * 1000, // 10分钟缓存
    });
  }

  /**
   * 2.1 搜索商品
   * GET /api/miniprogram/products/search/
   */
  public async searchProducts(
    params: ProductSearchParams
  ): Promise<ApiResponse<PaginationResponse<Product>>> {
    // 兼容旧字段：brand/origin -> brandId/originId
    const { brandId, originId, ...rest } = params;
    const normalizedParams = {
      ...rest,
      brandId: brandId ?? (params as any).brand,
      originId: originId ?? (params as any).origin,
    };

    return request.get<PaginationResponse<Product>>(`${this.BASE_PATH}/search/`, normalizedParams, {
      useCache: true,
      cacheTime: 2 * 60 * 1000, // 2分钟缓存
    });
  }

  /**
   * 2.2 搜索建议
   * GET /api/miniprogram/products/search_suggestions/
   */
  public async getSearchSuggestions(keyword: string): Promise<ApiResponse<string[]>> {
    return request.get<string[]>(
      `${this.BASE_PATH}/search_suggestions/`,
      { keyword },
      {
        useCache: true,
        cacheTime: 5 * 60 * 1000, // 5分钟缓存
        showLoading: false, // 搜索建议不显示loading
      }
    );
  }

  /**
   * 3.1 获取筛选选项
   * GET /api/miniprogram/products/filter_options/
   */
  public async getFilterOptions(): Promise<ApiResponse<FilterOptions>> {
    return request.get<FilterOptions>(`${this.BASE_PATH}/filter_options/`, undefined, {
      useCache: true,
      cacheTime: 30 * 60 * 1000, // 30分钟缓存
    });
  }
}

// 导出单例实例
export const productsApi = new ProductsApi();
export default productsApi;
