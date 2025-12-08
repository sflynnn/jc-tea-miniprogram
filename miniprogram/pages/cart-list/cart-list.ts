// pages/cart-list/cart-list.ts
import { updateTabBarSelected } from "../../utils/tabbar";

interface CartItem {
  id: number;
  productId: number;
  name: string;
  primaryImage: string;
  specName?: string;
  price: number;
  originalPrice?: number;
  quantity: number;
  maxQuantity?: number;
  checked: boolean;
  invalid?: boolean;
}

interface CartStoreGroup {
  storeId: number | string;
  storeName: string;
  checked: boolean;
  items: CartItem[];
}

Page({
  data: {
    cartGroups: [] as CartStoreGroup[],
    allChecked: false,
    editMode: false,
    totalPrice: '0.00',
    selectedCount: 0,
    invalidCount: 0,
    isLoading: false,
    isSubmitting: false,
    toastConfig: {
      visible: false,
      message: '',
      type: 'success' as 'success' | 'error' | 'warning' | 'info',
    },
  },

  onLoad() {
    this.loadMockCartData();
  },

  onShow() {
    // 页面显示时同步TabBar状态
    updateTabBarSelected(this, "/pages/cart-list/cart-list");
  },

  // TODO: 后续接入真实接口 / 本地存储
  loadMockCartData() {
    const cartGroups: CartStoreGroup[] = [
      {
        storeId: 1,
        storeName: '敬昌号官方旗舰店',
        checked: true,
        items: [
          {
            id: 101,
            productId: 1,
            name: '2023 年易武古树生茶 357g',
            primaryImage: '/assets/images/default-product.png',
            specName: '357g 饼装',
            price: 368,
            originalPrice: 428,
            quantity: 1,
            maxQuantity: 5,
            checked: true,
          },
          {
            id: 102,
            productId: 2,
            name: '陈年普洱熟茶砖 250g',
            primaryImage: '/assets/images/default-product.png',
            specName: '250g 砖装',
            price: 198,
            quantity: 2,
            maxQuantity: 10,
            checked: true,
          },
        ],
      },
      {
        storeId: 2,
        storeName: '敬昌号线下体验店',
        checked: false,
        items: [
          {
            id: 201,
            productId: 3,
            name: '普洱品鉴小样套装',
            primaryImage: '/assets/images/default-product.png',
            specName: '5 款口味',
            price: 128,
            quantity: 1,
            maxQuantity: 3,
            checked: false,
          },
        ],
      },
    ];

    this.setData(
      {
        cartGroups,
      },
      () => {
        this.recalculateSummary();
      },
    );
  },

  toggleEditMode() {
    this.setData({
      editMode: !this.data.editMode,
    });
  },

  onToggleStore(e: any) {
    const storeId = e.currentTarget.dataset.storeId;
    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        const nextChecked = !group.checked;
        return {
          ...group,
          checked: nextChecked,
          items: group.items.map((item) => ({
            ...item,
            checked: item.invalid ? item.checked : nextChecked,
          })),
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary(),
    );
  },

  onToggleItem(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        const items = group.items.map((item) => {
          if (item.id === id && !item.invalid) {
            return {
              ...item,
              checked: !item.checked,
            };
          }
          return item;
        });
        const allChecked = items.every((item) => item.invalid || item.checked);
        return {
          ...group,
          items,
          checked: allChecked,
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary(),
    );
  },

  onToggleAll() {
    const nextAllChecked = !this.data.allChecked;
    const cartGroups = this.data.cartGroups.map((group) => ({
      ...group,
      checked: nextAllChecked,
      items: group.items.map((item) => ({
        ...item,
        checked: item.invalid ? item.checked : nextAllChecked,
      })),
    }));

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary(),
    );
  },

  onQuantityChange(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const { value } = e.detail;

    const cartGroups = this.data.cartGroups.map((group) => {
      if (group.storeId === storeId) {
        return {
          ...group,
          items: group.items.map((item) => {
            if (item.id === id) {
              return {
                ...item,
                quantity: value,
              };
            }
            return item;
          }),
        };
      }
      return group;
    });

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary(),
    );
  },

  onDeleteItem(e: any) {
    const { storeId, id } = e.currentTarget.dataset;
    const cartGroups = this.data.cartGroups
      .map((group) => {
        if (group.storeId === storeId) {
          const items = group.items.filter((item) => item.id !== id);
          return {
            ...group,
            items,
          };
        }
        return group;
      })
      .filter((group) => group.items.length > 0);

    this.setData(
      {
        cartGroups,
      },
      () => {
        this.recalculateSummary();
        this.showToast('已删除商品', 'success');
      },
    );
  },

  onDeleteSelected() {
    const cartGroups = this.data.cartGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.checked),
      }))
      .filter((group) => group.items.length > 0);

    this.setData(
      {
        cartGroups,
      },
      () => {
        this.recalculateSummary();
        this.showToast('已删除选中商品', 'success');
      },
    );
  },

  onClearInvalid() {
    const cartGroups = this.data.cartGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.invalid),
      }))
      .filter((group) => group.items.length > 0);

    this.setData(
      {
        cartGroups,
      },
      () => this.recalculateSummary(),
    );
  },

  onCheckout() {
    if (this.data.selectedCount === 0) {
      this.showToast('请选择要结算的商品', 'warning');
      return;
    }

    if (this.data.isSubmitting) {
      return;
    }

    this.setData({ isSubmitting: true });

    // TODO: 接入订单确认页
    setTimeout(() => {
      this.setData({ isSubmitting: false });
      this.showToast('暂未接入下单流程', 'info');
    }, 600);
  },

  goToProducts() {
    wx.switchTab({
      url: '/pages/products-list/products-list',
    });
  },

  recalculateSummary() {
    const { cartGroups } = this.data;
    let totalPrice = 0;
    let selectedCount = 0;
    let invalidCount = 0;

    cartGroups.forEach((group) => {
      group.items.forEach((item) => {
        if (item.invalid) {
          invalidCount += 1;
        } else if (item.checked) {
          selectedCount += item.quantity;
          totalPrice += item.price * item.quantity;
        }
      });
    });

    const allChecked =
      cartGroups.length > 0 &&
      cartGroups.every(
        (group) =>
          group.items.length > 0 &&
          group.items.every((item) => item.invalid || item.checked),
      );

    this.setData({
      totalPrice: totalPrice.toFixed(2),
      selectedCount,
      invalidCount,
      allChecked,
    });
  },

  showToast(message: string, type: 'success' | 'error' | 'warning' | 'info' = 'success') {
    this.setData({
      toastConfig: {
        visible: true,
        message,
        type,
      },
    });

    setTimeout(() => {
      this.setData({
        'toastConfig.visible': false,
      });
    }, 2000);
  },

  onToastClose() {
    this.setData({
      'toastConfig.visible': false,
    });
  },
});
