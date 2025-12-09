Page({
  data: {

  },
  onLoad() {

  },
  onStartGame() {
    console.log("Start Game Clicked");
    wx.navigateTo({
      url: '/pages/game/game'
    });
  }
})
