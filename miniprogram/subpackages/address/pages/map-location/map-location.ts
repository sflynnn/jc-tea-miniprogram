// pages/map-location/map-location.ts
import { uiStore } from "../../../../store/index";

Page({
  onLoad() {
    uiStore.setCurrentPage("/pages/map-location/map-location");
    
    // 直接调用微信内置的位置选择器
    this.openLocationPicker();
  },

  // 打开微信位置选择器
  openLocationPicker() {
    wx.chooseLocation({
      success: (res) => {
        
        // 解析地址信息
        const addressData = this.parseAddress(res.address, res.name);
        
        // 返回上一页并传递数据
        const pages = getCurrentPages();
        const prevPage = pages[pages.length - 2];
        
        if (prevPage) {
          // 调用上一页的方法接收地址数据
          if (typeof (prevPage as any).onLocationSelected === "function") {
            (prevPage as any).onLocationSelected({
              name: res.name,
              address: res.address,
              province: addressData.province,
              city: addressData.city,
              district: addressData.district,
              addressDetail: addressData.detail,
              latitude: res.latitude,
              longitude: res.longitude,
            });
          }
        }
        
        // 返回上一页
        wx.navigateBack();
      },
      fail: (error) => {
        console.error("选择位置失败:", error);
        
        // 用户取消或失败，直接返回
        wx.navigateBack();
      },
    });
  },

  // 解析地址字符串，提取省市区信息
  parseAddress(address: string, name: string) {
    let province = "";
    let city = "";
    let district = "";
    let detail = "";

    // 常见的省级行政区关键词
    const provincePatterns = [
      /^(.+?省)/,
      /^(.+?自治区)/,
      /^(北京市|天津市|上海市|重庆市)/,
      /^(.+?特别行政区)/,
    ];

    // 提取省份
    for (const pattern of provincePatterns) {
      const match = address.match(pattern);
      if (match) {
        province = match[1];
        address = address.substring(province.length);
        break;
      }
    }

    // 提取城市
    const cityMatch = address.match(/^(.+?市)/);
    if (cityMatch) {
      city = cityMatch[1];
      address = address.substring(city.length);
    }

    // 提取区县
    const districtMatch = address.match(/^(.+?[区县])/);
    if (districtMatch) {
      district = districtMatch[1];
      address = address.substring(district.length);
    }

    // 剩余部分作为详细地址
    detail = address.trim() || name;

    return {
      province,
      city,
      district,
      detail,
    };
  },

});

