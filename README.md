这是一个 Chrome 浏览器插件，还在开发中。

# 安装方式
下载 src 目录，改名为“元素图文·雅集”，然后在 Chrome 管理扩展程序里打开开发者模式加载。

# 使用说明
推荐在古文島使用这个插件，地址：https://www.gushiwen.cn/

默认为手动模式，在页面上选择标题、作者（两行文字）后，点击插件图标，选择正文，点击确认，进入浮层编辑。

可以在 Chrome 管理扩展程序、键盘快捷键里给这个插件设置一个快捷键，例如：Ctrl+Q。

在插件图标上点右键可以切换到智能选择模式，自动识别标题、作者、正文。

在浮层中双击正文区域可以编辑正文。

# 字体下载
请自行查找、下载、安装“方正金陵”字体，以获得最佳效果。

# 摘录：与「随机诗文」联动
在「随机诗文」的诗文页点摘录按钮，整首（标题、朝代·作者、正文）会投递给雅集，新开「摘录」页并直接渲染成浮层卡片，可截图、可打印。

- 雅集侧：`manifest.json` 的 `externally_connectable` 已列入「随机诗文」的扩展 ID；接收逻辑在 `background.js` 的 `onMessageExternal`，落盘到 `storage.local` 的 `yajiPendingExcerpt` 后打开 `excerpt.html`。
- 「随机诗文」侧：设置页「摘录」一节填写雅集的 32 位扩展 ID（加载未打包扩展时 ID 因机器而异）。

# 插件功能
以下为打印时的样子：
## 背景图1
<img width="1000" height="660" alt="Snipaste_2026-04-04_00-39-36" src="https://github.com/user-attachments/assets/467fc1c5-2de9-4cfd-98b4-bed3526d2b82" />

## 背景图2
<img width="1000" height="660" alt="image" src="https://github.com/user-attachments/assets/1215559e-9e16-4d27-9a4e-a5c279a241df" />

## 无图模式，尺寸 A5
<img width="1000" height="660" alt="image" src="https://github.com/user-attachments/assets/6272f835-80da-4c32-9567-c0ea2cd3b2d4" />
