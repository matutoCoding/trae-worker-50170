export default defineAppConfig({
  pages: [
    'pages/home/index',
    'pages/orders/index',
    'pages/pricing/index',
    'pages/mine/index',
    'pages/court-detail/index',
    'pages/booking-confirm/index',
    'pages/bill-detail/index',
    'pages/coach-booking/index'
  ],
  window: {
    backgroundTextStyle: 'light',
    navigationBarBackgroundColor: '#22c55e',
    navigationBarTitleText: '网球中心',
    navigationBarTextStyle: 'white'
  },
  tabBar: {
    color: '#86909c',
    selectedColor: '#22c55e',
    backgroundColor: '#ffffff',
    borderStyle: 'white',
    list: [
      {
        pagePath: 'pages/home/index',
        text: '场地预约'
      },
      {
        pagePath: 'pages/orders/index',
        text: '我的预约'
      },
      {
        pagePath: 'pages/pricing/index',
        text: '价格说明'
      },
      {
        pagePath: 'pages/mine/index',
        text: '个人中心'
      }
    ]
  }
})
