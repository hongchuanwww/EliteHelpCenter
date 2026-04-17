const API_BASE    = 'https://1317490131-jnaw2tuq0o.ap-shanghai.tencentscf.com';
const ADMIN_PASS  = 'admin123';
const PAGE_SIZE   = 20;

Page({
  data: {
    authed:     false,
    inputPass:  '',
    loginError: false,
    loading:    false,
    list:       [],
    total:      0,
    page:       1,
    hasMore:    false,
  },

  onPassInput(e) { this.setData({ inputPass: e.detail.value }); },

  doLogin() {
    if (this.data.inputPass === ADMIN_PASS) {
      wx.setStorageSync('adminAuthed', true);
      this.setData({ authed: true, loginError: false });
      this.fetchList(1);
    } else {
      this.setData({ loginError: true });
    }
  },

  onLoad() {
    // Auto-login if previously authenticated
    if (wx.getStorageSync('adminAuthed')) {
      this.setData({ authed: true });
      this.fetchList(1);
    }
  },

  fetchList(page) {
    this.setData({ loading: true });
    wx.request({
      url: API_BASE + '/list?password=' + ADMIN_PASS + '&page=' + page,
      method: 'GET',
      success: (res) => {
        if (res.data && res.data.success) {
          const newList = page === 1
            ? res.data.data
            : this.data.list.concat(res.data.data);
          this.setData({
            list:    newList,
            total:   res.data.total,
            page:    page,
            hasMore: newList.length < res.data.total,
            loading: false,
          });
        } else {
          wx.showToast({ title: '加载失败', icon: 'none' });
          this.setData({ loading: false });
        }
      },
      fail: () => {
        wx.showToast({ title: '网络错误', icon: 'none' });
        this.setData({ loading: false });
      }
    });
  },

  loadMore() { this.fetchList(this.data.page + 1); },

  viewPoster(e) {
    const url = e.currentTarget.dataset.url;
    wx.previewImage({ urls: [url], current: url });
  },
});
