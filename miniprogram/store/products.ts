/**
 * 商品模块状态管理
 */

import { observable, action, runInAction } from "mobx-miniprogram";
import productsApi, {
  Product,
  ProductDetail,
  FilterOptions,
  HomeData,
  ProductListParams,
} from "../services/api/products";

export interface ProductsState {
  // 商品列表
  products: Product[];
  productDetail: ProductDetail | null;
  relatedProducts: Product[];

  // 首页数据
  homeData: HomeData | null;

  // 筛选选项
  filterOptions: FilterOptions | null;

  // 搜索相关
  searchKeyword: string;
  searchSuggestions: string[];
  searchResults: Product[];

  // 分页信息
  pagination: {
    page: number;
    pageSize: number;
    total: number;
  };

  // 加载状态
  loading: {
    products: boolean;
    detail: boolean;
    home: boolean;
    search: boolean;
    related: boolean;
  };

  // 错误信息
  error: {
    products: string | null;
    detail: string | null;
    home: string | null;
    search: string | null;
  };

  // 缓存时间戳
  cacheTimestamp: {
    home: number;
    filterOptions: number;
  };

  // Actions
  /**
   * 获取商品列表
   */
  fetchProducts: (params?: ProductListParams) => Promise<any>;

  /**
   * 获取商品详情
   */
  fetchProductDetail: (productId: number) => Promise<ProductDetail | null>;

  /**
   * 获取相关商品
   */
  fetchRelatedProducts: (productId: number) => Promise<Product[]>;

  /**
   * 获取首页数据
   */
  fetchHomeData: (forceRefresh?: boolean) => Promise<HomeData | null>;

  /**
   * 搜索商品
   */
  searchProducts: (keyword: string, params?: any) => Promise<any>;

  /**
   * 获取搜索建议
   */
  fetchSearchSuggestions: (keyword: string) => Promise<string[]>;

  /**
   * 获取筛选选项
   */
  fetchFilterOptions: (forceRefresh?: boolean) => Promise<FilterOptions | null>;

  /**
   * 清空商品详情
   */
  clearProductDetail: () => void;

  /**
   * 清空搜索结果
   */
  clearSearchResults: () => void;

  /**
   * 重置分页
   */
  resetPagination: () => void;
}

// 创建store
export const productsStore = observable<ProductsState>({
  // 初始状态
  products: [],
  productDetail: null,
  relatedProducts: [],
  homeData: null,
  filterOptions: null,
  searchKeyword: "",
  searchSuggestions: [],
  searchResults: [],

  pagination: {
    page: 1,
    pageSize: 20,
    total: 0,
  },

  loading: {
    products: false,
    detail: false,
    home: false,
    search: false,
    related: false,
  },

  error: {
    products: null,
    detail: null,
    home: null,
    search: null,
  },

  cacheTimestamp: {
    home: 0,
    filterOptions: 0,
  },

  // Actions

  /**
   * 获取商品列表
   * @param params 查询参数
   * @param append 是否追加到现有列表（用于加载更多）
   */
  fetchProducts: action(async function (
    this: ProductsState,
    params?: ProductListParams,
    append: boolean = false,
    requestOptions?: Record<string, any>
  ) {
    this.loading.products = true;
    this.error.products = null;

    try {
      const response = await productsApi.getProductList(params, requestOptions);

      runInAction(() => {
        if (response.success && response.data) {
          // 如果是追加模式，将新数据追加到现有列表
          if (append) {
            this.products = [...this.products, ...response.data.list];
          } else {
            this.products = response.data.list;
          }
          this.pagination = {
            page: response.data.page,
            pageSize: response.data.pageSize,
            total: response.data.total,
          };
        }
        this.loading.products = false;
      });

      return response.data;
    } catch (error: any) {
      runInAction(() => {
        this.error.products = error.message || "获取商品列表失败";
        this.loading.products = false;
      });
      throw error;
    }
  }),

  /**
   * 获取商品详情
   */
  fetchProductDetail: action(async function (this: ProductsState, productId: number) {
    this.loading.detail = true;
    this.error.detail = null;

    try {
      const response = await productsApi.getProductDetail(productId);

      runInAction(() => {
        if (response.success && response.data) {
          this.productDetail = response.data;
        }
        this.loading.detail = false;
      });

      return response.data;
    } catch (error: any) {
      runInAction(() => {
        this.error.detail = error.message || "获取商品详情失败";
        this.loading.detail = false;
      });
      throw error;
    }
  }),

  /**
   * 获取相关商品
   */
  fetchRelatedProducts: action(async function (this: ProductsState, productId: number) {
    this.loading.related = true;

    try {
      const response = await productsApi.getRelatedProducts(productId);

      runInAction(() => {
        if (response.success && response.data) {
          this.relatedProducts = response.data;
        }
        this.loading.related = false;
      });

      return response.data;
    } catch (error: any) {
      runInAction(() => {
        this.loading.related = false;
      });
      throw error;
    }
  }),

  /**
   * 获取首页数据（热销商品）
   * 返回热销商品列表，并转换为 HomeData 格式以保持向后兼容
   */
  fetchHomeData: action(async function (this: ProductsState, forceRefresh = false) {
    // 检查缓存（5分钟内不重复请求）
    const now = Date.now();
    if (!forceRefresh && this.homeData && now - this.cacheTimestamp.home < 5 * 60 * 1000) {
      return this.homeData;
    }

    this.loading.home = true;
    this.error.home = null;

    try {
      const response = await productsApi.getHomeData();

      runInAction(() => {
        if (response.success && response.data) {
          // 将 Product[] 转换为 HomeData 格式以保持向后兼容
          const hotProducts = response.data || [];
          this.homeData = {
            banners: [],
            newProducts: [],
            hotProducts: hotProducts,
            teaTypeProducts: {},
          };
          this.cacheTimestamp.home = Date.now();
        }
        this.loading.home = false;
      });

      return this.homeData;
    } catch (error: any) {
      runInAction(() => {
        this.error.home = error.message || "获取首页数据失败";
        this.loading.home = false;
      });
      throw error;
    }
  }),

  /**
   * 搜索商品
   */
  searchProducts: action(async function (this: ProductsState, keyword: string, params?: any) {
    this.loading.search = true;
    this.error.search = null;
    this.searchKeyword = keyword;

    try {
      const response = await productsApi.searchProducts({
        keyword,
        ...params,
      });

      runInAction(() => {
        if (response.success && response.data) {
          this.searchResults = response.data.list;
          this.pagination = {
            page: response.data.page,
            pageSize: response.data.pageSize,
            total: response.data.total,
          };
        }
        this.loading.search = false;
      });

      return response.data;
    } catch (error: any) {
      runInAction(() => {
        this.error.search = error.message || "搜索失败";
        this.loading.search = false;
      });
      throw error;
    }
  }),

  /**
   * 获取搜索建议
   */
  fetchSearchSuggestions: action(async function (this: ProductsState, keyword: string) {
    if (!keyword || keyword.trim().length === 0) {
      runInAction(() => {
        this.searchSuggestions = [];
      });
      return [];
    }

    try {
      const response = await productsApi.getSearchSuggestions(keyword);

      runInAction(() => {
        if (response.success && response.data) {
          this.searchSuggestions = response.data;
        }
      });

      return response.data || [];
    } catch (error: any) {
      // 静默处理错误
      return [];
    }
  }),

  /**
   * 获取筛选选项
   */
  fetchFilterOptions: action(async function (this: ProductsState, forceRefresh = false) {
    // 检查缓存（30分钟内不重复请求）
    const now = Date.now();
    if (
      !forceRefresh &&
      this.filterOptions &&
      now - this.cacheTimestamp.filterOptions < 30 * 60 * 1000
    ) {
      return this.filterOptions;
    }

    try {
      const response = await productsApi.getFilterOptions();

      runInAction(() => {
        if (response.success && response.data) {
          this.filterOptions = response.data;
          this.cacheTimestamp.filterOptions = Date.now();
        }
      });

      return response.data;
    } catch (error: any) {
      // 静默处理错误
      throw error;
    }
  }),

  /**
   * 清空商品详情
   */
  clearProductDetail: action(function (this: ProductsState) {
    this.productDetail = null;
    this.relatedProducts = [];
  }),

  /**
   * 清空搜索结果
   */
  clearSearchResults: action(function (this: ProductsState) {
    this.searchResults = [];
    this.searchKeyword = "";
    this.searchSuggestions = [];
  }),

  /**
   * 重置分页
   */
  resetPagination: action(function (this: ProductsState) {
    this.pagination = {
      page: 1,
      pageSize: 20,
      total: 0,
    };
  }),
});

export default productsStore;
