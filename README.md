# SNTI 深海船长人格全鉴测试（静态站）· **V1.0**

纯静态页面，可部署在任意 Web 服务器；以下为 **宝塔面板** 常见做法。

## 部署步骤

1. 将本目录 `SNTI-test` 整体打包（ZIP）上传到服务器。
2. 在宝塔「网站」中新建站点，根目录指向解压后的 **`SNTI-test`** 文件夹（使 `index.html` 为站点默认首页）。
3. 若放在子目录（例如 `https://域名/snti/`），请保证访问路径为 `.../snti/index.html`，静态资源相对路径 `./assets/`、`./snti-data.js` 才能正确加载。
4. 可选：在站点配置中开启 **gzip / Brotli** 压缩，加快 `index.html` 与脚本加载。

## 素材路径

| 用途 | 路径 |
|------|------|
| 12 人格插画（PNG 或 WebP，二选一即可） | `assets/captains/c01_abyss.png` … `c12_navigator.png`（见下表） |
| 社群通用图（可选） | `assets/blzx/logo.png`、`sub-logo.png`（或同名 `.webp`，两图并列显示）、`assets/blzx/hero-bg.jpg` / `.png` / `.webp` |

### 人格插画推荐导出尺寸

结果页插画容器为 **宽度随卡片约 280～360px（手机单列时接近全宽）**，CSS 限制 **`max-height: 220px`**（海报区整体偏扁，适合横向或方形人设图），使用 `object-fit: contain` 完整显示、不裁切比例。

| 项目 | 说明 |
|------|------|
| 网页上的「展示框」 | 约 **宽 ≤360px × 高 ≤220px**（双栏左侧一栏；竖图会在框内按比例缩小） |
| 建议原图导出 | **宽 900～1200px**，**高 900～1200px**（1:1 或 3:4 / 4:5 竖版均可），PNG 或 WebP |
| 下限 | 不低于 **640×640**，在 Retina 屏上更清晰 |

按上述尺寸导出即可，过大文件只会被缩小显示，不影响布局。

人格图文件名与 `captainId` 一致：

- `c01_abyss` `c02_blueprint` `c03_architect` `c04_survival` `c05_chill` `c06_collector`
- `c07_story` `c08_thrill` `c09_lost` `c10_hoarder` `c11_meme` `c12_navigator`

缺失插画或 blzx 素材时页面会自动降级，不会报错。

## 本地预览

直接用浏览器打开 `index.html`，或使用任意静态服务器（如 `npx serve .`）在目录内启动。
