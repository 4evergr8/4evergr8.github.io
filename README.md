# 工具箱

几个纯前端的小工具集合，一个静态站点，没有构建步骤、没有后端、没有第三方账号。**文字类工具的运算全部发生在浏览器里，不上传任何数据，页面加载完就能断网使用。**

在线地址：<https://4evergr8.github.io>

---

## 工具一览

| 工具 | 页面 | 说明 | 联网 |
| --- | --- | --- | --- |
| AV / BV 互转 | `pages/avbv.html` | B 站稿件 `av` 号与 `BV` 号互相转换，支持批量 | 否 |
| 兽音译者 | `pages/beast.html` | 把文字变成「嗷呜啊~」，也能还原回来 | 否 |
| Base64 | `pages/base64.html` | UTF-8 安全的编解码，标准 / URL 安全两种字母表 | 否 |
| 佛曰 | `pages/foyue.html` | 与佛论禅 V1「佛曰：……」的加密与解密 | 否 |
| 文言文加解密 | `pages/wenyan.html` | 魔曰 Abracadabra，把文字加密成文言文，密文与官网互通 | 首次需加载 4.8 MB 引擎 |
| 字幕转换 | `pages/subtitle.html` | LRC / SRT / VTT 互转，支持多文件批量 | 否 |
| SRT 编辑器 | `pages/srtedit.html` | 拖入 .srt 逐条改时间与文本，多选批量删除 / 平移 | 否 |
| 浏览器 OCR | `pages/ocr.html` | tesseract.js 本地识别中英日文字 | 首次需下载模型 |
| 反向图片搜索 | `pages/image.html` | 传图床拿外链，一键跳到 12 个搜图站 | 是 |
| IP 信息查询 | `pages/ip.html` | 公网出口、归属地、运营商 + WebRTC 泄漏检测 | 是 |

## 目录结构

```
├── index.html          首页，自包含样式（彩色磁贴布局）
├── pages/              子页面，每个工具一个文件
│   ├── avbv.html
│   ├── beast.html
│   ├── base64.html
│   ├── foyue.html
│   ├── wenyan.html
│   ├── subtitle.html
│   ├── srtedit.html
│   ├── ocr.html
│   ├── image.html
│   └── ip.html
├── css/
│   └── style.css       工具页样式；每个工具页在 body 上带 page-xxx 类，取首页对应磁贴的颜色
└── js/
    ├── common.js       公共层：主题、输入框自动增高、复制、Toast
    ├── avbv.js         各工具的算法实现
    ├── beast.js
    ├── base64.js
    ├── foyue.js
    ├── wenyan.js       魔曰 Abracadabra 的薄封装
    ├── aes.js          纯 JS 的 AES-256-CBC，仅供佛曰使用
    ├── subtitle.js     字幕解析 / 生成
    ├── srtedit.js      SRT 编辑器的解析、渲染与批量操作
    ├── ocr.js
    ├── image.js
    ├── ip.js
    └── vendor/      旧的内嵌引擎，已改为 CDN 加载，不再引用（可删）
```

子页面顶部只有一个「回主页」按钮，工具之间不互相跳转，统一从首页进。主题开关放在首页右上角，选择存在 localStorage 里，所有工具页共用这个设置。

## 本地跑起来

```bash
python -m http.server 8000
# 或者 npx serve
```

然后打开 <http://localhost:8000>。

直接双击用 `file://` 打开也能看，但浏览器只在 **HTTPS 或 localhost** 下才允许读取剪贴板，所以 OCR 和图搜的「读剪贴板」按钮会失效；`Ctrl / Cmd + V` 粘贴图片不受影响。文言文页在 `file://` 下也拿不到 CDN 引擎（模块脚本受 CORS 限制），要用本地 http 服务打开。

## 实现要点

**AV / BV** — av 号与固定值异或后按 58 进制映射到一张乱序字母表，再交换两位得到 12 位 BV 号。常量已与线上真实稿件的 `aid` / `bvid` 对拍校验。BV 号大小写敏感。

**兽音** — 每个字符转 4 位十六进制，按位置递增的偏移量映射到密钥中两位字符的组合。密钥是 4 个互不相同的字符（默认 `嗷呜啊~`），密文固定为 `key[3] key[1] key[0]` + 正文 + `key[2]`，因此密钥填错时可以从密文反推。只能处理 BMP 内的字符（U+0000–U+FFFF），emoji 会丢失信息。

**佛曰** — 明文 → UTF-16LE 字节 → PKCS#7 补位 → AES-256-CBC（固定密钥）→ 逐字节映射成咒字。因为字节 ≥ 128 时会插入转义字，同一段明文每次加密结果都可能不同。仅支持 V1；V2「如是我闻」额外套了一层 7z(LZMA)，浏览器端没有合适的实现，粘贴进来会给出提示。

**文言文** — 用开源项目 [魔曰 Abracadabra](https://github.com/SheepChef/Abracadabra) 的 v3.8.0 浏览器构建，`js/wenyan.js` 只做一层封装，没有改动算法。引擎不再内嵌，改成从 jsDelivr 按版本号加载 `abracadabra-cn@3.8.0/dist/abracadabra-cn.js`（ESM，`import()` 动态导入后挂回 `window['abracadabra-cn']`）。注意不能用同包的 `.umd.cjs`：jsDelivr 把它返回成 `application/node`，浏览器会以 MIME 类型不对为由拒绝执行；unpkg 的 MIME 是对的，但国内速度不如 jsDelivr。明文经 Unishox2 压缩、AES-256 加密后，按文言句式模板铺开成文，所以同一段文字每次加密出来的句子都不同。默认密钥 `ABRACADABRA` 与官网一致，两边密文可以互解。引擎未就绪或下载失败时，点按钮会给出对应提示；「稀释」「骈文」「高级加密」等选项没有开放，走默认配置。

**Base64** — 编码前先做 UTF-8 编码，中文和 emoji 都不会乱码。解码时自动忽略换行空格，标准与 URL 安全字母表都能识别，不用手动切换。

**字幕转换** — 三种格式先解析成统一的中间结构 `[{ start, end, text }]`，再由它生成目标格式，所以任意两种都能互转。SRT / VTT 自带结束时间；LRC 只有起始时间，结束时间按下面两条规则补：

- 原 LRC **带空行条目**（`[01:23.45]` 后面没有文字）→ 用该时间戳作为上一行的结束时间，这是准确值；
- 原 LRC **不带空行** → 用下一行的起始时间推断，最后一行按 3 秒计，结果里会给出提示。

反过来转成 LRC 时，默认在每条的结束时间点写一行空的时间戳，播放器才知道何时收起上一行；不需要可以关掉。文件按 UTF-8 读取，解码失败自动退回 GBK。

**SRT 编辑器** — 只处理 SRT，解析结果是一维数组 `[{ start, end, text, sel }]`，编辑时直接改模型、导出时按当前顺序重新编号，所以删掉中间几条不会留下断号。解析对格式比较宽容：缺序号、条目之间没空行、用 `00:00:01.000` 点号分隔、CRLF 换行都能读。偏移是整条平移（起止同时加减），撞到 0 秒就停住、时长不变；列表顺序即导出顺序，不会自动按时间重排。

**OCR** — tesseract.js v5，识别在浏览器本地完成，图片不出本机。首次使用要从 jsDelivr 下载识别模型（中文约 20 MB），之后被浏览器缓存，可离线使用。语言可切中英 / 中日英 / 英文 / 繁中。

## 联网部分依赖的外部服务

这三个工具依赖外部服务，换环境或换服务商时改对应位置即可：

| 用途 | 依赖 | 在哪改 |
| --- | --- | --- |
| OCR 引擎与模型 | jsDelivr 上的 `tesseract.js@5` 和 `@tesseract.js-data` | `ocr.html` 里的 `<script src>` |
| 图床 | 写死在代码里的地址，需支持 `POST /upload/{key}` 和 `GET /download/{key}` | `js/image.js` 顶部的 `IMAGE_HOST` |
| IP 查询 | 依次尝试 `ipwho.is` → `api.ip.sb/geoip` → `api64.ipify.org`，谁先返回用谁 | `js/ip.js` 顶部的 `SOURCES` |
| WebRTC 泄漏检测 | STUN 服务器 `stun.l.google.com:19302` | `js/ip.js` 的 `probeStun()` |

图片上传到图床后拿到的是**公开链接**，任何人拿到都能访问，别传敏感内容。

## 其他

- 首页是彩色磁贴（便当盒）布局，每个工具固定一种粉彩色。工具页沿用首页对应磁贴的颜色作为强调色：标题下的色条、主按钮、输入 / 输出面板标题栏、拖拽区和结果卡片头部都跟着变色。实现方式是给 `body` 加 `page-xxx` 类（如 `page-avbv`），在 `css/style.css` 顶部统一定义 `--tone` / `--tone-deep`；新增工具页时照抄一个类即可。
- 明暗主题跟随系统，首页右上角的按钮可以手动切换，选择存在 localStorage 里，所有页面共用。
- 电脑和手机都做了适配：窄屏下输入 / 输出面板改为单列，按钮排成两列，字号不小于 16px 防止 iOS 聚焦时自动放大。
