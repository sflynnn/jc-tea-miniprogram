import request from "../request";
import type { ApiResponse } from "../../types/api";

// 首页内容项类型
export interface HomeSectionItem {
  id?: number;
  itemType: "image" | "product" | "shop" | "link" | "text";
  title?: string;
  subtitle?: string;
  content?: string;
  imageUrl?: string | null; // 接口返回的是 imageUrl
  linkType?: "product" | "category" | "page" | "url";
  linkId?: number;
  linkUrl?: string;
  extraData?: any;
  sortOrder?: number;
}

// 首页区块配置类型
export interface HomeSectionConfig {
  autoPlay?: boolean;
  interval?: number;
  indicatorDots?: boolean;
  showCountdown?: boolean;
  countdownEndTime?: string;
  displayCount?: number;
  scrollable?: boolean;
  layout?: string; // 'grid'
  columns?: number;
  bgColor?: string;
  keywords?: string[];
}

// 首页区块类型
export interface HomeSection {
  id: number;
  sectionType:
    | "banner"
    | "shop_info"
    | "quick_links"
    | "promotion_card"
    | "product_carousel"
    | "text_module"
    | "shop_list";
  title: string;
  subtitle?: string;
  config?: HomeSectionConfig;
  position: number;
  items: HomeSectionItem[];
}

// 首页数据响应类型
export interface HomePageData {
  sections: HomeSection[];
}

class HomeApi {
  /**
   * 获取完整首页数据
   */
  public async getHomePageData(
    sectionType?: string,
    options?: { skipCache?: boolean }
  ): Promise<ApiResponse<HomePageData>> {
    const params = sectionType ? { sectionType } : undefined;
    return request.get<HomePageData>(
      "/home/app/page/",
      params,
      {
        useCache: true,
        cacheTime: 5 * 60 * 1000, // 5分钟缓存
        ...options, // 允许覆盖配置，如 skipCache
      }
    );
  }

  /**
   * 根据类型获取区块
   */
  public async getSectionByType(sectionType: string): Promise<ApiResponse<HomeSection>> {
    return request.get<HomeSection>(`/home/app/sections/${sectionType}/`, undefined, {
      useCache: true,
      cacheTime: 2 * 60 * 1000, // 2分钟缓存
    });
  }
}

export const homeApi = new HomeApi();
export default homeApi;
