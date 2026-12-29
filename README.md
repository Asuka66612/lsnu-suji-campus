# 乐山师范学院 · 苏稽校区 3D 写实校园漫游（v4）

基于 Three.js 的苏稽校区互动校园。v4 依据 16 张 2026 年 12 月校园实拍照片与公开设计资料，把图书馆之外的**教学、行政、文体、生活建筑和西大门全部重建为 Blender 精模**（Draco 约 0.88 MB），再叠加 v3 的扫描树木、行人、远景大学城和电影镜头。

在线试玩：<https://asuka66612.github.io/lsnu-suji-campus/>

![v4 中轴：西大门望向鼎堂图书馆，左立德楼 / 右逸夫馆](renders/campus_v4_axis.png)

![v4 校园核心鸟瞰：明理楼飞檐塔楼群、立德楼、图书馆、逸夫馆与风华苑](renders/campus_v4_aerial.png)

## v4 校园建筑实拍重建（本次升级）

### 重建范围与依据

- 依据用户提供的 16 张 2026-12 校园实拍（明理楼飞檐塔楼、立德楼白色门形立面、逸夫馆密肋格栅、西大门石塔与校名石、风华苑宿舍、禾丰园、室外球场等）。
- 用公开资料校核了每栋楼的**层数、建筑高度与功能**（见下表）：乐山市校地共建产教融合基地建设项目《初步设计说明》（中建西南院，2024-11）、乐山市自然资源和规划局《建设工程规划许可证》、学校官方微信《乐师新生篇（十三）｜一文读懂双校区！》与学校官网搬迁/迎新报道。
- 仍然不是测绘级 1:1 数据：平面位置沿用 v3 《校园总览图》，尺度依据实拍观感、层数与层高反推；**无实拍依据的楼栋细节（窗间分格等）为风格一致的合理补全**。

| 楼栋 | 真实依据 | v4 模型形态 |
| --- | --- | --- |
| 明理楼 A/B/C/D（理工组团 1-1~1-4） | 5F 26.2 m / 7F 35.8 m / 10F 49.9 m / 9F 45.4 m；屋面完成面至幕墙顶点 37.5 / 47.1 / 61.5 / 56.7 m | 灰白石材框 + 深色竖向格栅 + 通高玻璃梯厅 + 白柱廊；**翘角飞檐深灰坡顶**、格栅灯笼冠、飞檐脊帽；C 栋正面竖排「明理楼」 |
| 明理楼 E（综合分析测试中心 1-5） | 3F 21.3 m | 70 m 横长玻璃裙楼、浅色竖肋、屋顶光伏架；「明理楼E栋」标识 |
| 立德楼（行政楼 1-8） | 4F 18.75 m | 36 m 宽白色门形立面：通高玻璃门洞 + 两侧各 4 道竖窗；深色格栅带 + 深挑檐；东/西面长玻璃带与白柱；右侧竖排「立德楼」 |
| 逸夫馆（文体中心 1-9） | 4F 23.9 m，含会堂、篮球/排球/体操馆与游泳池 | 52 m 宽密肋白色竖向格栅、深色玻璃幕墙、底层柱廊、微起坡大深挑檐；「逸夫馆」 |
| 韵升楼（音乐学院 1-6） | 4F 22.8 m | 4 层带形窗教学楼 + 屋顶砖红圆形大厅、同心钢环 + 放射梁 + 小飞檐亭 |
| 行知楼（公共教学楼 1-7） | 5F 23.95 m | U 形 5 层院落、白柱 + 浅色横带 + 橙红细线、屋顶通透钢桁架 |
| 梅庄（校史馆 1-11） | 3F 15.65 m | 青砖灰瓦院落：重檐坡顶主楼 + 木柱窗格 + 东西厢房 + 院墙门楼 |
| 禾丰园（学生食堂） | 4 层，配电梯 | 每层退台的白色楼板 + 玻璃 + 细白竖肋，外加一跑室外大楼梯，屋顶上人平台 |
| 风华苑 1—8 幢 | 2×15F、3×14F、1×13F、2×11F | 白色格栅立面、灰色竖向遮阳带、网格窗；深挑檐坡顶 + 屋顶机房小飞檐；每栋有楼名 |
| 西入口 | 对称**双石塔**门楼 + 三开间门洞 + 校名石 | 双侧花岗岩时钟塔（校徽青铜圆盘 + 红褐竖带）、三开间石构门楼与钢栅门；门口校名石（红色「乐山师范学院」+ 英文） |

渲染成品（全部 Blender 5.3 Cycles / OptiX GPU 自己渲染，1920×1080）：

| 明理楼 · 飞檐塔楼群 | 西大门 · 双塔与校名石 |
| --- | --- |
| ![明理楼](renders/campus_v4_mingli.png) | ![西大门](renders/campus_v4_gate.png) |

| 风华苑宿舍 | 韵升楼 / 行知楼 |
| --- | --- |
| ![风华苑](renders/campus_v4_dorm.png) | ![韵升楼](renders/campus_v4_yunsheng.png) |

网页实机截图：`renders/campus_v4_web_default.png`（小人逛校）、`campus_v4_web_orbit.png`（鸟瞰）、`campus_v4_web_cine.png`（电影镜头）、`campus_v4_web_night.png`（夜景）。

### 工程与验证

- 网页资产：`src/assets/campus_v4.glb` — **0.88 MB**（Draco）、245,682 tris、164 个网格 / 19 种材质、20 个 landmarkId（`b1..b9, b11..b20, west-entrance`），与 `library.glb`、`trees_scanned.glb` 并行加载，三件都就绪才关加载页；失败时自动回退到旧程序化建筑。
- 建模脚本：
  - `tools/blender/campus_v4_build.py` — 材质、盒体/飞檐/环形累积器、文本与 GLB 导出入口
  - `tools/blender/campus_v4_towers.py` — 明理楼 A-E、立德楼、逸夫馆、行知楼、韵升楼、梅庄、禾丰园、风华苑
  - `tools/blender/campus_v4_gate.py` — 西大门双塔、三开间门楼、校名石
  - `tools/blender/campus_v4_preview.py` — 导入 `library.glb` 搭景、HDRI + Cycles 渲染核对（6 个机位）
  - 可编辑模型：`renders/campus_v4_model.blend`
- 网页端：新 GLB 载入后按 `landmarkId` 移除 20 个旧程序化体块；网格带 `landmarkId` extras，可点击/标签/小地图照常工作。夜间玻璃与标识发光延续原氛围预设。
- 同步更新：`campusData.js` 的简介、层高标注 `labelY`、碰撞盒 `COLLIDERS`、小地图 `MINIMAP_BUILDINGS`（按新平面尺寸/塔楼位置）。
- 验证：`npm run build` 通过；GPU 浏览器（RTX 5060，ANGLE D3D11）多模式回归 0 异常，`campusV4Loaded=true`、`libraryLoaded=true`、88 株树、19 名行人；加载页在三个 GLB 就绪后才关闭。

### 参考链接

- [四川省教育厅《乐山师范学院，“上新”！》](https://m.163.com/dy/article/L6AS1ALO0514CK0I.html)
- [乐山师范学院《一校两区并进 同心共向未来——学校苏稽校区搬迁工作正式启动》](http://www.lsnu.edu.cn/info/1038/13921.htm)
- [乐山师范学院《聚焦启用节点 校领导带队赴苏稽校区调研》](http://www.lsnu.edu.cn/info/1038/13852.htm)
- [乐山市校地共建产教融合基地建设项目 初步设计说明（中国建筑西南设计研究院，2024-11）](https://gpx.ccgp-sichuan.gov.cn/gpx-bid-file/ZF_JGBM_000008/zone/2024/12/15/project/gpx-template/8a69cac29641801b01964306aa536963.pdf?accessCode=53a0faee5c0a4484afabf61b035d99f2)
- [乐山市自然资源和规划局 建设工程规划许可证（1-1~1-12 号楼栋数印证）](https://www.leshan.gov.cn/preview/resources/attachment/f1bb/f1bbafc9147640b1bcd41e4c60383c6f.pdf)
- 《乐师新生篇（十三）｜一文读懂双校区！》 (2026-08-31) 与学校官方微信「拼豆版乐师校园」（2026-10-18）

> 备注：公开资料只用于核对建筑功能、层数与体量；模型几何全部为本项目代码生成、Blender 渲染，未使用任何第三方建筑模型。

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
- `src/scene/buildings.js` — 旧版程序化建筑与球场（v4 GLB 载入后按 landmarkId 替换其中 20 处）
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
- `src/assets/campus_v4.glb` — v4 实拍重建的其余校园建筑（Draco，0.88 MB，245,682 tris）
- `tools/blender/campus_v4_*.py` — v4 建模 / 渲染脚本
- `renders/campus_v4_*.png` — v4 Blender 渲染成品
- `renders/campus_v4_model.blend` — 可编辑的 v4 校园模型工程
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
