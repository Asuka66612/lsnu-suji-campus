# 乐山师范学院 · 苏稽校区 3D 漫游（初稿）

基于 Three.js 的校园 3D 互动网页初稿：参考校园总览图和实景照片，用程序化建模做了一次**风格化还原**（非测绘级 1:1 复原）。

在线试玩：<https://asuka66612.github.io/lsnu-suji-campus/>

## Blender 渲染图 · 图书馆 v2（写实重制）

对照提供的实拍照片重建，并通过 Blender MCP 在 Blender 5.3 中搭景，Cycles（OptiX GPU，320 samples + 降噪）渲染：

| 主视觉 · 广场斜视 | 正立面 · 广场中轴 |
| --- | --- |
| ![图书馆主视觉](renders/library_v2_hero.png) | ![图书馆正立面](renders/library_v2_front.png) |

![立面细节：退台叠板、玻璃幕墙、悬浮挑檐](renders/library_v2_detail.png)

- 三张成品均为 1920×1080 PNG，位于 `renders/library_v2_*.png`
- 可编辑工程：[`renders/library_studio_v2.blend`](renders/library_studio_v2.blend)（贴图已打包）
- 建模脚本：[`tools/blender/library_v2_build.py`](tools/blender/library_v2_build.py)；影棚/环境脚本：[`tools/blender/library_v2_studio.py`](tools/blender/library_v2_studio.py)
- v2 变化：真正按实拍重建四层退台叠板、条形铝板挑檐、通高玻璃中庭与细柱廊；加入由 Poly Haven CC0 的 HDRI 天空、PBR 石材铺地、草坪、真实叶片卡片和枝干生成的树木、绿篱、路灯与国旗。网页使用的 `src/assets/library.glb` 也已同步换成 v2（约 5 MB）。
- 上一版卡通风格渲染保留在 `renders/archive_v1/`；对应脚本 `mcp_studio_scene.py` / `mcp_studio_dusk.py`。

## 已有玩法

- 小人逛校：`WASD` / 方向键移动，`Shift` 跑动，`Space` 跳跃，拖拽转视角，滚轮拉近
- 鸟瞰视角、第一人称、自动导览
- 晨 / 昼 / 暮 / 夜 氛围切换
- 换装、金秋 / 盛夏切换、建筑标签开关、楼宇索引、小地图点击传送

## 本地运行

```bash
npm install
npm run dev       # http://127.0.0.1:4173/
npm run build     # 输出到 dist/
npm run preview   # 预览构建产物
```

推送到 `main` 分支后，GitHub Actions 会自动构建并部署到 GitHub Pages（见 `.github/workflows/deploy.yml`）。

## 目录

- `index.html` — 页面骨架与 UI
- `src/main.js` — 渲染循环、模式、输入、相机、导览
- `src/data/campusData.js` — 23 处楼宇 / 出入口、导览站点、碰撞体
- `src/scene/` — 建筑、环境、细节、角色与贴图
- `src/ui/minimap.js` — 小地图
- `src/assets/library.glb` — 用 Blender 依据实拍图重建的「鼎堂-图书馆」v2 精模
- `tools/blender/library_v2_build.py` — 重建 v2 图书馆 GLB 的脚本
- `tools/blender/library_v2_studio.py` — v2 HDRI/PBR 广场、树木与相机渲染场景
- `tools/blender/build_library.py` — v1 建模脚本（历史保留）

## 说明

- 布局与名称为初稿，建筑细节、部分设施描述尚未逐项核实，用于对外展示前请先校对。
- 当前已知待打磨：标签避让、水面与设施的行走碰撞、远景体块质感。
