# 圣诞汪汪炮 · Dora 午夜木刻版

[在线打开圣诞汪汪炮](https://markrushb.github.io/SecretSanta/)

雪山、松林、教堂与鎏金月亮由程序在画布上逐笔绘制，再由 Three.js 分层渲染。镜头移动时远近景产生视差。地球周围的金色轨道参考了旧星图的装饰。

小狗的斑纹、垂耳、毛发和蝴蝶结都由 Three.js 绘制。等待时小狗会眨眼和歪头，蓄力时把飞行墨镜戴好，落地后抬起墨镜。脸部参考 Dora 抬头的近照，卷耳参考戴耳花时的照片，吐舌笑脸参考她在紫藤花下的神情。浅粉波点耳花、额头的心形装饰和小衣服是立体模型。后脑和尾巴由程序建模。模型使用根据照片生成的局部纹理，包含可辨认的脸部、耳朵和腿部白毛。网页可离线加载这些材质，不需要原始照片。

## 中文与 English

首次打开默认为中文。点右上角的 **EN** 或 **中文** 即可切换，弹窗和飞行期间也可以切换。浏览器允许本地存储时会记住语言偏好。切换语言不会翻译玩家姓名、重新分配礼物或重置进度。

The game opens in Chinese by default. Select **EN** in the top right to play in English. Add at least two players, each with one labeled gift. Start the draw and take turns on the same device. Tap **Charge & launch** to find out whose gift you get, then select **Next player** before handing over the device. Switching languages keeps the names, turn and assignments intact.

## 背景音乐 / Music

打开页面时自动尝试以 70% 音量循环播放花儿乐队的《平安夜》。若浏览器限制自动播放，首次点击游戏页面后会重试。右上角音符可暂停或继续，扬声器控制音乐和游戏音效。也可以临时选择本机 MP3，文件不会上传，刷新后恢复默认曲目。

“Ping An Ye” by The Flowers starts on repeat at 70% volume. If your browser blocks autoplay, tap the game to start the music. Use the music note to pause or resume, and the speaker to mute all sound. A local MP3 stays on your device and replaces the default song until you reload.

## 聚会怎么玩

用新版 Chrome 或 Edge 打开上方链接。要离线玩，可以先按下方的开发步骤构建，再双击 `dist/index.html`。游戏资源和 Three.js 都在 HTML 里，可离线运行。显示动画需要 WebGL 2。音效、玩法和全屏按钮在右上角。

1. 每位朋友带来一份写有自己名字的礼物。依次输入名字，也可以批量粘贴名单。重名时用不同昵称。
2. 点击「开始抽奖」。大家在同一台设备上按名单顺序轮流操作。
3. 轮到自己时，点击「蓄力发射」。Dora 会冲出大气层，看一眼越变越小的地球，翻身飞回雪地，最后从礼物堆里抱出一份礼物。
4. 看到「小明抽到了小红的礼物」，表示小明领取小红带来的礼物。记好结果，点击「下一位」再传递设备。
5. 最后一人点击「完成抽奖」。选「再玩一轮」会保留名单，开局时重新分配。

本轮会在开局时一次性随机分配好所有礼物。每份礼物只出现一次，每人恰好领取一份，没人会领到自己的礼物。两人参加时会直接互换。允许两人互抽。

## 进度和隐私

游戏不向服务器发送名单。浏览器允许本地会话存储时，当前标签页会记住名单、分配及进度。刷新可恢复，动画中刷新会回到同一个人的待发射界面，礼物不变。点击「返回名单」并确认会清除本轮分配。关闭标签页后请勿依赖进度恢复。

这是共用设备的聚会游戏。点击「下一位」会收起结果，能访问浏览器开发者工具的人仍然可以查看本轮分配。

## 本地开发

使用 Node.js 22 和 npm，进入源码目录后运行以下命令。

```sh
npm ci
npm test
npm run build
```

构建会重写 `dist/index.html`。推送到 `2026` 分支时，GitHub Actions 会运行测试、构建页面并将 `dist/` 发布到 GitHub Pages。仓库的 `main` 分支仍保留上一版及其发布流程，两条分支共用同一个站点。

- `index.html` 和 `style.css` 定义界面、标题装饰和响应式布局。
- `i18n.js` 集中管理中文和英文界面、提示及错误消息。
- `main.js` 控制名单、抽奖流程和会话恢复。
- `draw.js` 对礼物序号做 Fisher–Yates 洗牌，若出现自己抽到自己，就整轮重新洗牌。随机数取自浏览器的 crypto.getRandomValues。
- `draw.test.js` 检查 2 到 100 人的随机分配和输入校验。
- `game.js` 控制镜头、飞行轨迹、角色动作、粒子和鱼眼效果。
- `landscape.js` 绘制星空、山脊、雪地、松枝和冬夜村庄，并控制视差。
- `impression.js` 在最后一次渲染时加入刻线、纸纹和油墨色阶。
- `orbit.js` 控制星空、地球着色、太空镜头和回程时间。`earth.webp` 包含地表和云层，海陆轮廓来自 [Natural Earth](https://www.naturalearthdata.com/) 的 [World Atlas](https://github.com/topojson/world-atlas) 数据，许可见 `WORLD-ATLAS-LICENSE.txt`。
- `bows.js` 绘制波点布料、立体耳花、爱心和小珍珠，并让耳花跟着耳朵轻轻晃动。
- `fluff.js` 在前额和耳根间生成带自然分缝的卷毛，发射时毛尖向后飘动。
- `portrait.js` 与 `dora-uv.webp` 定义立体头部、眼睑、耳朵与照片纹理。
- `shapes.js`、`coat.js`、`cast.js` 和 `world.js` 生成 Three.js 模型与雪景。
- `fx.js` 使用 Web Audio 合成短音效。
- `music.js` 管理背景音乐。`build.mjs` 校验 `ping-an-ye.mp3` 的 SHA-256，并把原文件内嵌到离线 HTML。歌曲版权归相应权利人所有。

Three.js 采用 MIT 许可，许可全文位于 `THREE-LICENSE.txt` 和打包 HTML 中。
