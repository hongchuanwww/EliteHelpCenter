// 重写 Page 构造器，自动注入分享能力
const originalPage = Page;
Page = function(config) {
  // 分享给好友
  if (!config.onShareAppMessage) {
    config.onShareAppMessage = function() {
      return {
        title: '引力理赔快讯生成器',
        path: '/pages/index/index',
      };
    };
  }
  // 分享到朋友圈
  if (!config.onShareTimeline) {
    config.onShareTimeline = function() {
      return {
        title: '引力理赔快讯生成器',
      };
    };
  }
  originalPage(config);
};

App({
  onLaunch() {
    // 页面跳转时自动开启分享菜单
    if (wx.onAppRoute) {
      wx.onAppRoute(function() {
        wx.showShareMenu({
          withShareTicket: true,
          menus: ['shareAppMessage', 'shareTimeline'],
        });
      });
    }
  },
});
