# TideStudio · 潮汐剧情工作台

面向 Windows 的本地分支剧情编辑器。节点画布与剧本共享同一份数据，可以边写台词边连分支，在试玩中验证选项条件和数值变化。桌面版可离线使用，作品保存在本机。

![双栏编辑与演出时间轴](docs/editor.png)

## 从源码运行

使用 Windows x64、Node.js 24、PowerShell 7、.NET Framework 4.x 的 C# 编译器、Microsoft Edge 和 WebView2 Runtime。首次构建需要联网获取 npm 依赖和指定版本的 WebView2 SDK。

~~~powershell
npm.cmd ci
npm.cmd test
npm.cmd run desktop
.\DesktopApp\Tide.exe
~~~

测试通过本机 Edge 运行。打包会在 DesktopApp 生成程序、依赖库和说明，移动时请保留整个目录。重新构建前请先退出程序。

## 给第一场戏选地点

左侧「地点」打开独立目录。输入 **海棠市 / 星光公寓 / 三楼 / 302室**，点「创建并用于当前节点」。也可以逐级添加子地点。地点可搜索、改名、移动和记录环境备注，详情页列出使用该地点的剧情节点。

![多级场景地点管理](docs/places.png)

续写默认沿用地点。需要换场时，在剧本的「场景地点」下拉框中切换。旧版章节的场景描述保留在「世界」中。

## 写第一段剧情

1. 新建作品，填写开场台词。按 Ctrl+Enter 续写，回到上一个节点添加其他选项。
2. 从选项右侧圆点拖到目标节点左侧，也可以在下拉框内选择跨章去向。
3. 在「人物」和「变量」中设置初值，展开「条件与结果」配置门槛与数值增减。点「试玩」验证分支。
4. 用 Ctrl+S 保存。作品库可打开独立的借水示例。更多操作见[快速上手](studio/快速上手.txt)。

作品默认保存在 Windows 文档目录下的 TideStudio 文件夹。History 保留历史副本。使用「另存完整备份」导出 .tide.json，再从作品库导入为独立副本。TXT 用于阅读。请另存重要作品备份。

## 当前边界

- 演出时间轴记录分镜笔记，写作助手生成可复制的提示词。
- .tide.json 是桌面编辑器格式，不直接导入游戏引擎。无需安装 UE 或下载游戏工程。
- 编辑器使用 React、React Flow、Lucide 和 WebView2。详见[第三方声明](ThirdPartyNotices.txt)及打包目录中的 WebView2 许可文件。
