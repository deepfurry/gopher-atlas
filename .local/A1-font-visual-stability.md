# A1 字体加载与视觉稳定性

2026-12-03 · 基线 `1f73058` · Windows Chrome 158，Astro 静态构建。

## 基线与根因

- Chrome DevTools Protocol 采集 Network、Performance、逐帧截图、布局偏移及实际使用的字体。前后使用同一份合成快照，由同一测试脚本在 loopback 上提供静态构建，包含中文、英文、中英混排、Go 代码、行内及长块公式。冷缓存清空浏览器缓存，刷新使用普通 Reload。限速为 150 ms 延迟、1.6 Mbps 下行、0.75 Mbps 上行。桌面视口 1365 px，移动端 360 px。
- 基线 4 个 Plex WOFF2 由 CSS 触发。受限首页首绘后仍有 4 个字体响应未完成。关闭入场 JS 和页面过渡的对照里，Plex 替换仍发生，但标题始终保持可见。
- 单独将 JS 增加 1.1 秒延迟时，基线首页约 996 ms 开始绘制可见文字，约 1.65 秒换完字体，约 2.69 秒才被 JS 置为透明后重新淡入。内页 Header 同样会从 `0.8` 淡回 `1`。已缓存的返回首页导航仍能复现 Hero 从透明入场，同时原生页面快照在做 180 ms 淡入淡出。
- 普通刷新及站内跨页时，基线字体请求会收到 `304`。公式以外的页面不请求 KaTeX 字体，但仍加载包含 KaTeX 的共享 CSS。

## 实施与验证

- 保留 `swap`。Sans 400/500/600 从 71,024 B / 三个静态文件改为 45,712 B / 一个 Latin 可变文件，Mono 400 仍为 14,708 B。逐字比较 232 个 Latin 字符，三个使用字重的字符覆盖、advance 和垂直度量一致。500/600 的部分字形轮廓坐标有差异。受限网络的单独对照采用同样的布局和 CSS，只把 Sans 换回静态并 preload 400/500。两种方案都提前发现了字体，但静态 600 仍晚于首绘。可变方案覆盖全部三个字重，所有页面 preload Sans，首页再 preload 首屏标签用的 Mono。
- CSS 从首绘开始分组上移动画，标题、导航和正文保持不透明。进入首页的原生导航跳过 Hero 入场。导航快照在 180 ms 的内容过渡期间显示新 Header，亮暗切换仍使用 420 ms 圆形揭幕。保留滚动提示和 reduced motion。
- Public 根据 Markdown 渲染结果把 KaTeX CSS 写入需要公式的页面 `<head>`。同一份 CSS 的字体 URL 由 Vite 重写为带哈希的 `/_astro/` 路径。360 px 视口里，长公式在 320 px 容器内横向滚动，页面宽度保持 360 px。浏览器确认 MathML、KaTeX 字体、代码高亮和中英文切换。开发预览 POST 保持 `private, no-store`，产出 MathML 和错误原文并能加载本地公式字体。构建验收覆盖无效公式降级、非公式页省去 KaTeX CSS、preload 与 CSS 的 URL 一致。
- Worker 本地静态资产响应验证了 Plex 和 KaTeX WOFF2 的 `font/woff2`、ETag 和 `public, max-age=31556952, immutable`。HTML 仍使用 `public, max-age=0, must-revalidate`。

| 对照场景                            | 修复前                    | 修复后                             |
| ----------------------------------- | ------------------------- | ---------------------------------- |
| 受限网络首页 Sans 请求发现至完成    | 约 1.15–1.76 秒，CSS 发现 | 约 0.18–1.20 秒，HTML preload 发现 |
| 受限网络首页首绘后完成的 Plex 文件  | 4 个                      | 0 个（本次采样）                   |
| 延迟 JS 时首页标题最低不透明度      | 0                         | 1                                  |
| 内页 Header 最低不透明度            | 0.8                       | 1                                  |
| 普通首页刷新到达 origin 的字体请求  | 4 个 `304`                | 0 个                               |
| 冷缓存公式随笔 WOFF2 请求、桌面 CLS | 6 个，0.00325             | 4 个，0.00105                      |
| 无公式页面共享 CSS，构建原始大小    | 63.4 KB                   | 34.9 KB                            |

同源首页 → 随笔列表 → 随笔详情 → 首页以及移动端切换英文详情均完成；热缓存没有重复下载 Plex，已访问过的公式字体在语言切换时也复用。数据是浏览器单次对照采样，按字体时序和可见性判定，FCP 有运行间波动。

## 仍存在的问题

极慢或字体加载失败时，`swap` 仍可能产生一次回退字体替换。受限移动端公式页可见后仍可能加载 Mono 和 KaTeX 字体。混排中文继续使用系统字体，浏览器复核中中文由 Noto Sans SC 渲染。700 和斜体沿用浏览器合成，未增加下载。已测布局偏移很小，未加入平台相关的字体度量覆盖。此次验收使用本地构建和 Chromium，生产边缘响应、Safari 和 Firefox 未实测。

参考 [LibreCosta Engineering Standards](https://github.com/librecosta/standards) 与 [Cloudflare 静态资产响应头](https://developers.cloudflare.com/workers/static-assets/headers/)。
