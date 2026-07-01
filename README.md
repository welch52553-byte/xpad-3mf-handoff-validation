# xpad-3mf-handoff-validation

一个用于验证"网页一键跳转进 Bambu Studio"可行性的最小化测试站点。背景是把某配置器的模型下载流程从 STL+zip 改造为 3MF + 协议直跳,这个仓库只做技术验证,不含任何产品代码。

## 快速开始

```bash
node server.js
```

打开 `http://localhost:5173`。需要本机已安装 [Bambu Studio](https://bambulab.com/en/download/studio)。

如果要在另一台设备(比如 Windows)上测试,把这台机器的地址通过内网穿透(如 `ngrok http 5173`)暴露出去,在那台设备的浏览器里打开同一个页面。

## 页面功能

- **方案 3(核心)**:两个按钮分别触发 `bambustudio://open?file=<url>` 和 `bambustudioopen://<url>` 协议,附带失焦启发式日志、结果记录表格,可一键导出 Markdown 方便贴回交接文档。
- **方案 4(降级)**:提供 `public/sample.3mf` 下载,配合浏览器"始终以此类型打开"设置,验证协议之外的兜底方案。
- **方案 1 / 2**:纯信息面板,列出需要在装有 OpenSCAD 的机器上单独核对的命令,网页本身不做验证。

`public/sample.3mf` 是用 `scripts/make_sample_3mf.py` 手写生成的最小合法 3MF(一个 20mm 立方体),仅用于验证协议/格式是否被接受,不代表任何产线渲染质量。

## 已验证结论(macOS,Bambu Studio 官方正式版 v02.07.00.55)

以下结论均来自实测 + 对照 [BambuStudio 开源代码](https://github.com/bambulab/BambuStudio) 得到,不是猜测:

1. **`bambustudioopen://` 在 macOS 上可行,但 URL 必须做 `encodeURIComponent`。**
   源码里 `MacOpenURL`([GUI_App.cpp](https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/GUI/GUI_App.cpp))对协议后的内容调用了 `url_decode()`,如果直接拼裸 URL(比如 `bambustudioopen://http://host/file.3mf`),里面裸露的 `://` 会在到达匹配逻辑前就被系统 URL 解析层打乱——现象是"App 被拉起、但没有任何反应、模型也没加载",很容易被误判为协议本身不可行。正确格式必须是编码后的:`bambustudioopen://${encodeURIComponent(url)}`。
   编码正确后,完整链路会依次出现:浏览器"是否要打开 Bambu Studio"确认 → App 内"来源不受信任,是否继续"确认 → App 自行发起 HTTP 下载(实测服务器日志里能看到 `User-Agent: BambuStudio/02.07.00.55`)→ 模型加载成功。

2. **`bambustudio://open?file=<url>` 在 macOS 上完全无效,和版本/网络无关。**
   用 `PlistBuddy` 和 `lsregister -dump` 直接检查本机安装的 App 和源码里的 [`Info.plist.in`](https://github.com/bambulab/BambuStudio/blob/master/src/platform/osx/Info.plist.in),确认 macOS 上 `CFBundleURLTypes` 只注册了 `bambustudioopen`,从未注册过 `bambustudio`。对照源码([GUI_App.cpp:1120](https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/GUI/GUI_App.cpp#L1120))可以看到 `bambustudio://open?file=` 走的是命令行参数解析(`init_params->input_files`),这是 Windows 注册表协议关联(`HKCR\bambustudio\shell\open\command`)的典型模式,macOS 上没有对应实现。**这个协议入口需要单独在 Windows 上实测,不能用 macOS 的结果类推。**

3. **协议下载路径硬性要求 `.3mf` 扩展名,`.stl` 直链会被直接拒绝。**
   下载入口最终都会走到 `Plater::import_model_id`([Plater.cpp](https://github.com/bambulab/BambuStudio/blob/master/src/slic3r/GUI/Plater.cpp)),里面有:
   ```cpp
   if (!extension.Contains(".3mf") && !extension.Contains(".3MF")) {
       msg = _L("Download failed, unknown file format.");
       return;
   }
   ```
   文件名/扩展名从 URL 路径(或 `&name=` 参数)取得,不看 `Content-Type`。这意味着后端把渲染输出从 STL 切到 3MF **不是可选优化,而是协议跳转能跑通的硬前提**。(该限制只针对协议下载这条路径;手动拖拽 / File → Open 导入 `.stl` 不受影响,走的是不同的通用导入逻辑。)

## 待验证

- Windows 下 `bambustudio://open?file=<url>` 的真实表现(弹窗行为、点击确认后能否正确加载)。
- 跨域名白名单之外的直链在 Windows 上是否也会弹"不受信任来源"确认框,还是有不同表现。

## 免责声明

本仓库仅用于内部技术验证,不构成 Bambu Studio 官方行为的承诺——具体版本更新可能改变上述结论,建议对照当时安装的 Bambu Studio 版本重新核实。
