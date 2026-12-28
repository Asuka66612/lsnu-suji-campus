# 乐山师范学院 · 苏稽校区 3D 写实校园漫游（v3）

基于 Three.js 的苏稽校区互动校园：在 v2 写实图书馆精模的基础上，v3 加入**真实扫描树木、具象化校园行人、远景校园/大学城建筑群和五镜头电影巡游**。

在线试玩：<https://asuka66612.github.io/lsnu-suji-campus/>

![西入口广场 · 金秋](renders/campus_v3_plaza.png)

![鸟瞰全校 · 扫描树群、远景建筑与大学城天际线](renders/campus_v3_orbit.png)

## v3 真实感升级

### 1. 真实扫描树木（Poly Haven CC0）

- 使用 [Island Tree 01](https://polyhaven.com/a/island_tree_01) 与 [Island Tree 02](https://polyhaven.com/a/island_tree_02)（作者 Rob Tuytel · scanning/processing，Rico Cilliers · cleanup/processing）。
- 原始 160 万 / 107 万三角面的扫描树在 Blender 5.3 中减面为两套 LOD：
  - `island01`：LOD0 78,000 tris / LOD1 15,000 tris，规范树高 9.2 m
  - `island02`：LOD0 72,000 tris / LOD1 14,000 tris，规范树高 7.3 m
- 网页 `src/assets/trees_scanned.glb` 约 **4.45 MB**（Draco 压缩 + 1K WebP 贴图）；场景中按 1K 贴图、2 个树种、88 株实例化栽植（30 株近景 LOD0 + 58 株远景/周边 LOD1），集中在西入口广场、中央理水花园与校园/大学城边界。
- 金秋模式下，金色林荫通过片元着色器按叶片亮度调成琥珀金；盛夏切回绿叶。LOD0 投射阴影，LOD1 不投射阴影，兼顾细节与帧率。
- 可复现流程：
  - 下载 CC0 源文件：`node tools/assets/fetch_polyhaven_tree.mjs island_tree_01 island_tree_02`
  - Blender 构建/减面/导出：`blender --background --python tools/blender/build_scanned_trees.py`
  - 构建报告：`tools/assets/trees/build_report.json`
- Blender 预览：[`renders/scanned_trees_v3.png`](renders/scanned_trees_v3.png)

### 2. 校园行人

- `src/scene/pedestrians.js` 生成 **19 名**低多边形学生，并复用共享几何体和材质：
  - 15 名步行者沿 9 条路线巡行（西广场环线、图书馆引道、花园南北步道与曲线园路、禾丰园广场、风华苑步道、北入口镜池、运动场路）
  - 4 名学生在西广场和禾丰园广场成对驻足交谈
- 角色带有髋/膝/肩/肘关节和步态循环：腿部摆动 + 膝盖屈伸、手臂反向摆臂、身体上下起伏、转弯缓动、路径端点停留；服装、发型、背包/托特包、肤色和身高均有变化。

### 3. 远景校园建筑与大学城天际线

- 新增 `src/scene/contextBuildings.js`，在校园测绘范围外以北、东、南为主布置 **58 栋**环境建筑，包括教学组团、带坡顶的学院楼、住宅塔楼、玻璃幕墙创新楼及街区道路/绿化带。
- 5 套立面贴图（含独立夜景发光贴图）与 10 种纯色材质，几何体按材质合并为 **15 个 draw call**；夜间环境窗光强度调为校内主建筑的 45%，不抢主体。
- 说明：这些建筑是**艺术化补全的大学城环境**，并非官方测绘的新增校区建筑；无楼宇标签、不参与点击导览。

### 4. 电影镜头巡游（5 镜 / 1 分 13 秒）

- 顶部新增「电影镜头」模式。每镜有自己的相机位置样条与注视点样条（Catmull-Rom、按弧长匀速采样），镜间为电影式硬切：
  1. **西入口 · 银杏迎宾**（14 s）：从校门外穿过西大门，沿礼仪中轴推向图书馆
  2. **鼎堂图书馆 · 立面巡礼**（15 s）：沿南广场横移，完整展开四层叠板与玻璃中庭
  3. **北湖生活区 · 湖畔航拍**（13 s）：从北湖水面眺望禾丰园、风华苑与大学城
  4. **中央理水花园 · 低空穿行**（16 s）：沿溪流、石桥与两岸树冠低空滑行
  5. **银杏广场 · 全景回望**（15 s）：拉升越过广场与西大门，在新天际线中收束
- 底部控制条：上一镜 / 下一镜、暂停/播放、可拖动进度条、时间码、0.5× / 1× / 1.5× / 2× 调速、退出。
- 快捷键：`空格` 暂停/继续，`←` / `→` 切镜，`Esc` 退出；播放时自动隐藏标签、小地图、角色 HUD，并加电影暗角与上下遮幅。
- 可直接分享任一镜头/氛围：
  - `./?mode=cine&t=50&paused=1` — 停在花园低空镜头
  - `./?mode=cine&t=65.5&time=sunset` — 夕阳下的全景回望
  - `./?mode=orbit&time=night&season=summer` — 夜景 + 盛夏
  - `./?time=morning&season=summer` — 清晨盛夏

| 02 鼎堂图书馆 · 立面巡礼 | 04 中央理水花园 · 低空穿行 |
| --- | --- |
| ![电影镜头：图书馆立面](renders/campus_v3_cinematic_library.png) | ![电影镜头：中央理水花园](renders/campus_v3_cinematic_garden.png) |

### 5. 其他打磨

- 校车环线改走外围市政道路，不再在页面刷新后横在西入口相机与小人之间；广场三面旗移到广场西侧，礼仪中轴无遮挡。
- 标签加入屏幕避让：避开顶部 HUD、近景提示条、小地图和彼此重叠；电影模式下全部隐藏。
- 原先的方块落叶改为带透明贴图的银杏扇形小叶片；花坛改为石质花池 + 深浅常绿灌丛 + 细小花簇；移除镜头特写下显廉价的锥形芦苇和低模灌木。
- 修复 Lucide 图标未挂载的问题；新增 SVG 站点图标；相机阴影类型与 Three.js r188 对齐。

## 图书馆 v2 写实重制

对照提供的实拍照片重建，并通过 Blender MCP 在 Blender 5.3 中搭景，Cycles（OptiX GPU，320 samples + 降噪）渲染：

| 主视觉 · 广场斜视 | 正立面 · 广场中轴 |
| --- | --- |
| ![图书馆主视觉](renders/library_v2_hero.png) | ![图书馆正立面](renders/library_v2_front.png) |

![立面细节：退台叠板、玻璃幕墙、悬浮挑檐](renders/library_v2_detail.png)

- 三张成品均为 1920×1080 PNG，位于 `renders/library_v2_*.png`
- 可编辑工程：[`renders/library_studio_v2.blend`](renders/library_studio_v2.blend)（贴图已打包）
- 建模脚本：[`tools/blender/library_v2_build.py`](tools/blender/library_v2_build.py)；影棚/环境脚本：[`tools/blender/library_v2_studio.py`](tools/blender/library_v2_studio.py)
- v2 变化：真正按实拍重建四层退台叠板、条形铝板挑檐、通高玻璃中庭与细柱廊；加入 Poly Haven CC0 的 HDRI 天空、PBR 石材铺地、草坪和细节植栽。网页使用的 `src/assets/library.glb` 约 5 MB。
- 上一版卡通风格渲染保留在 `renders/archive_v1/`。

## 已有玩法

- 小人逛校：`WASD` / 方向键移动，`Shift` 跑动，`Space` 跳跃，拖拽转视角，滚轮拉近
- 鸟瞰视角、第一人称、12 站地标自动导览（「自动导览」）
- 电影镜头五镜巡游（「电影镜头」）
- 晨 / 昼 / 暮 / 夜 氛围切换
- 换装、金秋 / 盛夏切换、建筑标签开关、23+2 处楼宇索引、小地图点击传送
- 点击建筑查看简介 / 快速传送

## 本地运行

```bash
npm install
npm run dev       # http://127.0.0.1:4173/
npm run build     # 输出到 dist/
npm run preview   # 预览构建产物
```

推送到 `main` 分支后，GitHub Actions 会自动构建并部署到 GitHub Pages（见 `.github/workflows/deploy.yml`）。

## 目录

- `index.html` — 页面骨架、模式切换条、电影镜头控制条
- `src/main.js` — 渲染循环、模式、输入、相机、导览与标签避让
- `src/data/campusData.js` — 23 处楼宇 / 出入口、导览站点、碰撞体、校车环线
- `src/scene/environment.js` — 地形、水系、道路、广场、围墙
- `src/scene/buildings.js` — 主校区 23 组建筑与球场
- `src/scene/contextBuildings.js` — v3 远景教学/住宅/大学城天际线（合并绘制）
- `src/scene/trees.js` — v3 扫描树木实例化、金秋/盛夏叶色
- `src/scene/pedestrians.js` — v3 关节化行人、行走路线与交谈组
- `src/scene/cinematic.js` — v3 五镜电影相机、时间轴与播放控制
- `src/scene/details.js` — 花池、路灯、长椅、旗帜、校车、落叶、星点等细节
- `src/scene/avatar.js` — 可换装的主角小人
- `src/scene/textures.js` — 程序化立面、地砖、屋顶等 Canvas 贴图
- `src/ui/minimap.js` — 小地图
- `src/assets/library.glb` — Blender 重建的「鼎堂-图书馆」v2 精模
- `src/assets/trees_scanned.glb` — v3 扫描树 LOD 包（Draco + WebP）
- `public/draco/` — Three.js Draco 解码器
- `tools/blender/library_v2_build.py` / `library_v2_studio.py` — 图书馆 v2 建模/渲染
- `tools/blender/build_scanned_trees.py` — 扫描树减面、LOD、GLB 导出、预览渲染
- `tools/assets/fetch_polyhaven_tree.mjs` — 下载 CC0 树源并校验 MD5
- `tools/assets/trees/build_report.json` — 扫描树构建统计
- `renders/campus_v3_*.png` — v3 网页实机截图
- `renders/scanned_trees_v3.png` — Blender 扫描树预览
- `renders/library_v2_*.png` — 图书馆 v2 影棚渲染
- `renders/library_studio_v2.blend` — 可编辑 v2 影棚工程
- `renders/archive_v1/` — 上一版资料

## 素材许可

- 扫描树源模型：Poly Haven，[Island Tree 01](https://polyhaven.com/a/island_tree_01) / [Island Tree 02](https://polyhaven.com/a/island_tree_02)，**CC0 1.0**。
- 图书馆 v2 的 HDRI、石材/草地/树皮/叶片贴图：Poly Haven，**CC0 1.0**（来源信息见 `tools/assets/library_v2/` 及原 v2 脚本）。
- 其余建筑、角色、行人、花园和 UI 为本项目程序化制作。

## 说明

- 校园主体布局与 1—23 号建筑编号依据校内《校园总览图》及航拍照片的风格化复原，不是测绘级 1:1 数据；对外展示前请继续校对细节。
- 新增远景建筑群为氛围补全，不代表真实校区扩建规划。
- 扫描树使用 Draco 解码，需通过 HTTP(S) 访问（直接双击 `file://` 打开 `index.html` 不可用）。
