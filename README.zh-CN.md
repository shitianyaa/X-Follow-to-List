# X Follow to List 增强版

[English](README.md) · 简体中文

基于 [DrErwin 原版](https://github.com/DrErwin/X-Follow-to-List) 的增强分支。除了从关注列表筛选账号批量加入 X 列表外，**现在无需先关注，可直接导入名单解析并批量添加**。

## 新增了什么

- **导入自定义名单**：支持粘贴用户名、`@用户名`、X 个人主页链接，或导入 TXT/CSV 文件。自定义名单与关注列表独立筛选、合并导入，重复账号自动去重。
- **补全账号统计**：缺失的粉丝数、关注数、发帖数会标为「未知」，可按需只补查缺失数据的账号。
- **中英文即时切换**：默认跟随浏览器语言，点击面板右上角地球图标即可原地切换，无需刷新页面。

## 操作演示

在「自定义名单」里粘贴用户名或主页链接，无需先关注即可直接解析账号资料：

<p align="center">
  <img src="assets/demo/import-custom-list.gif" width="360" alt="在扩展面板的自定义名单中粘贴用户名与主页链接并实时解析账号资料">
</p>

<details>
<summary>展开查看批量加入列表与筛选关注列表（录自旧版中文界面）</summary>

勾选账号并粘贴目标列表链接即可批量添加：

<p align="center">
  <img src="assets/demo/add-to-list.gif" width="680" alt="将勾选的账号批量加入 X 列表，查看导入进度">
</p>

打开自己的「正在关注」页面并向下滚动，扩展会自动捕获加载出的账号：

<p align="center">
  <img src="assets/demo/capture-following.gif" width="680" alt="滚动关注列表，查看已捕获的账号数">
</p>

按关键词、数据范围或互关状态筛选并勾选要添加的账号：

<p align="center">
  <img src="assets/demo/filter-accounts.gif" width="360" alt="在扩展面板里筛选并勾选账号">
</p>

</details>

## 安装

1. 点击本仓库的 **Code → Download ZIP**，解压到一个固定目录。
2. 打开 `chrome://extensions/` 或 `edge://extensions/`，开启「开发者模式」。
3. 点击「加载已解压的扩展程序」，选择 [`extension-dist`](extension-dist) 文件夹（安装后请勿删除或移动）。

## 使用方法

登录 X 后，在任意 X 页面点击扩展图标打开面板：

- **自定义名单**：粘贴 `@alice, bob, https://x.com/carol` 或导入 TXT/CSV 文件，点击「解析名单」。若未读到资料，在当前标签页点开任意账号头像，等主页加载完再试。
- **关注列表**：打开自己的「正在关注」页面并滚动加载，再在面板的「关注列表」里筛选。

勾选账号后，在面板底部粘贴目标 X 列表的分享链接，勾选确认并开始导入。

## 说明

扩展使用你当前登录的 X 会话在本地运行。建议先用少量账号测试，遇到限流等待倒计时结束再继续。账号缓存与任务记录仅保存在本地，详见[隐私政策](PRIVACY.md)。本扩展为独立非官方工具，与 X Corp. 无关。
