const logger = wx.getRealtimeLogManager ? wx.getRealtimeLogManager() : null;

module.exports = {
  info(...args) {
    console.log(...args);
    if (logger) logger.info(...args);
  },
  warn(...args) {
    console.warn(...args);
    if (logger) logger.warn(...args);
  },
  error(...args) {
    console.error(...args);
    if (logger) logger.error(...args);
  },
};
