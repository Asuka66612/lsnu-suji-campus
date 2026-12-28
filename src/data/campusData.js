// EXACT 1:1 layout aligned directly to the official 《校园总览图》 board image!
// Coordinate orientation matches the map board image directly:
//   -X = LEFT  = 北入口 (North Entrance)
//   +X = RIGHT = 足球场 / 风华苑7-8幢 / 商业楼
//   -Z = TOP   = 韵升楼 / 行知楼 / 商业楼A-B & Upper Lake
//   +Z = BOTTOM = 西入口 (West Entrance) / 立德楼 / 体育馆 / 足球场

export const CATEGORY_META = {
  landmark: { label: '核心与出入口', color: '#2b5485' },
  academic: { label: '教学科研楼群', color: '#3b6f93' },
  living: { label: '餐饮与学生公寓', color: '#c48332' },
  sports: { label: '体育运动区', color: '#2e8364' },
  commercial: { label: '商业与景观区', color: '#8f5a87' },
};

// All 23 official numbered buildings + West/North entrances matching Map Image 1!
export const LANDMARKS = [
  {
    id: 'b10-library',
    num: '10',
    name: '鼎堂-图书馆',
    category: 'landmark',
    major: true,
    short: '深挑檐 · 四层退台叠板 · 通高玻璃中庭',
    x: -20,
    z: 14,
    labelY: 22.3,
    camOffset: { x: 16, y: 23, z: 63 },
    spawn: { x: -20, z: 42, yaw: 0 },
    desc: '苏稽校区中轴核心，正对西入口银杏水景广场，三面被中央景观湖环抱。主立面四层银白水平叠板逐级退台，夹着中央通高玻璃幕墙；顶部是深灰金属悬浮深挑檐，底面铺有条形铝板。首层通高玻璃大堂前立一排细柱廊，中央铜色框玻璃门，宽阔台阶、白色栏杆与两侧绿化台地共同构成入口。',
  },
  {
    id: 'west-entrance',
    num: '西',
    name: '西入口（正门水景广场）',
    category: 'landmark',
    major: true,
    short: '主形象入口 · 银杏夹道与方池喷泉',
    x: -20,
    z: 84,
    labelY: 11,
    camOffset: { x: 0, y: 24, z: 46 },
    spawn: { x: -20, z: 82, yaw: 0 },
    desc: '面向西侧主干道的主入口广场，对称排列双排金黄银杏与中央方形镜面喷泉水池，视线直通鼎堂-图书馆，左侧立德楼、右侧体育馆形成气派的礼仪夹景。',
  },
  {
    id: 'north-entrance',
    num: '北',
    name: '北入口（中央理水花园轴）',
    category: 'landmark',
    major: true,
    short: '镜面水池 · 生态花园曲径 · 直望图书馆',
    x: -162,
    z: 4.5,
    labelY: 11,
    camOffset: { x: -46, y: 28, z: 0 },
    spawn: { x: -152, z: 4.5, yaw: -Math.PI / 2 },
    desc: '对应实拍航拍视角的北入口礼仪轴线：宽幅素白现代门廊迎面衔接浅水镜面池，向内延展出由绿茵草坡、蜿蜒溪流、飘逸白石曲径、双排银杏与小拱桥构成的中央生态花园，尽头直望鼎堂-图书馆。',
  },
  {
    id: 'b1-mingli-a',
    num: '1',
    name: '明理楼A栋',
    category: 'academic',
    major: false,
    short: '明理组团东侧教学楼',
    x: -84,
    z: 56,
    labelY: 20,
    camOffset: { x: 18, y: 20, z: 34 },
    spawn: { x: -84, z: 79, yaw: 0 },
    desc: '明理楼梳齿状教学楼群之一（东起第1栋），深灰坡屋顶搭配素白立面，北连E栋连廊，南临林荫道，与立德楼隔街相望。',
  },
  {
    id: 'b2-mingli-b',
    num: '2',
    name: '明理楼B栋',
    category: 'academic',
    major: false,
    short: '明理组团中东教学楼',
    x: -104,
    z: 56,
    labelY: 20,
    camOffset: { x: 0, y: 20, z: 34 },
    spawn: { x: -104, z: 79, yaw: 0 },
    desc: '明理楼教学组团核心板楼，两翼采光通风极佳，楼间设有安静的庭院绿地与休憩长椅，方便课间穿行。',
  },
  {
    id: 'b3-mingli-c',
    num: '3',
    name: '明理楼C栋',
    category: 'academic',
    major: false,
    short: '明理组团中西教学楼',
    x: -125,
    z: 56,
    labelY: 20,
    camOffset: { x: 0, y: 20, z: 34 },
    spawn: { x: -125, z: 79, yaw: 0 },
    desc: '明理楼组团主力智慧教学楼之一，与B栋、D栋共同通过E栋水平连廊无缝串联，雨天也能自由穿梭全教学区。',
  },
  {
    id: 'b4-mingli-d',
    num: '4',
    name: '明理楼D栋',
    category: 'academic',
    major: false,
    short: '明理组团西侧教学楼（近北入口）',
    x: -145,
    z: 56,
    labelY: 20,
    camOffset: { x: -20, y: 20, z: 34 },
    spawn: { x: -145, z: 79, yaw: 0 },
    desc: '紧靠北入口通道的明理楼西端楼宇，白色竖向立面韵律规整，深蓝灰坡屋顶与全校风貌高度统一。',
  },
  {
    id: 'b5-mingli-e',
    num: '5',
    name: '明理楼E栋',
    category: 'academic',
    major: true,
    short: '明理组团横向主连廊大楼',
    x: -115,
    z: 34,
    labelY: 19,
    camOffset: { x: -24, y: 26, z: -34 },
    spawn: { x: -115, z: 25, yaw: Math.PI },
    desc: '横贯A、B、C、D四栋教学楼北侧的骨架连廊楼，面向中央景观湖与银杏绿带，是整个明理楼群的交通与交流枢纽。',
  },
  {
    id: 'b6-yunsheng',
    num: '6',
    name: '韵升楼',
    category: 'academic',
    major: false,
    short: '环抱圆形草坪的学院楼',
    x: -135,
    z: -36,
    labelY: 19,
    camOffset: { x: 24, y: 24, z: 32 },
    spawn: { x: -120, z: -22, yaw: 0.7 },
    desc: '坐落于北入口右上侧，独特的弧形/L形院落围合出一片圆形翠绿草坪花园与弯月步道，兼具安静雅致的学院氛围与园林意境。',
  },
  {
    id: 'b7-xingzhi',
    num: '7',
    name: '行知楼',
    category: 'academic',
    major: true,
    short: 'U形对称院落教学楼',
    x: -91,
    z: -34,
    labelY: 20,
    camOffset: { x: 18, y: 26, z: 36 },
    spawn: { x: -91, z: -15, yaw: 0 },
    desc: 'U形经典学院对称布局，南向敞开拥抱中央景观湖与曲桥绿洲，白墙深灰坡屋顶大气典雅，寓意“知行合一、笃学践行”。',
  },
  {
    id: 'b8-lide',
    num: '8',
    name: '立德楼',
    category: 'academic',
    major: true,
    short: '方形天井院落综合楼',
    x: -54,
    z: 56,
    labelY: 19,
    camOffset: { x: -18, y: 24, z: 36 },
    spawn: { x: -54, z: 77, yaw: 0 },
    desc: '位于西入口广场西侧、明理楼A栋之东，四方回廊围合出采光天井中庭，深蓝灰四坡屋顶庄重明快，与鼎堂-图书馆隔水相望。',
  },
  {
    id: 'b9-gym',
    num: '9',
    name: '体育馆',
    category: 'sports',
    major: true,
    short: '双采光天窗现代综合体育馆',
    x: 34,
    z: 58,
    labelY: 20,
    camOffset: { x: 24, y: 30, z: 48 },
    spawn: { x: -4, z: 58, yaw: -Math.PI / 2 },
    desc: '紧邻西入口广场东侧，宏大的现代矩形场馆配备深蓝灰折面屋盖与两组标志性通透采光天窗矩阵，东侧暖木色竖向格栅立面直面足球场。',
  },
  {
    id: 'b11-meizhuang',
    num: '11',
    name: '梅庄',
    category: 'commercial',
    major: false,
    short: '湖畔雅致人文庭院建筑',
    x: -60,
    z: -38,
    labelY: 13,
    camOffset: { x: 16, y: 16, z: 22 },
    spawn: { x: -60, z: -24, yaw: 0 },
    desc: '延续老武大西迁乐山“梅庄”历史文脉，小巧雅致的深灰瓦顶四合庭院掩映在行知楼旁碧水翠林间，自带浓郁书卷气。',
  },
  {
    id: 'b12-hefeng',
    num: '12',
    name: '禾丰园（学生食堂）',
    category: 'living',
    major: true,
    short: '三层玻璃幕墙食堂 · 外置观景大楼梯',
    x: 34,
    z: -22,
    labelY: 18,
    camOffset: { x: -24, y: 20, z: 32 },
    spawn: { x: 16, z: -22, yaw: -Math.PI / 2 },
    desc: '实景航拍中最亮眼的校园建筑之一！通透白框三层玻璃餐饮综合体，外立面配有飘逸的斜向室外观景大楼梯与出挑深灰平屋顶，北邻绿茵球场、南接红蓝篮球场。',
  },
  {
    id: 'b13-fh1',
    num: '13',
    name: '风华苑1幢',
    category: 'living',
    major: false,
    short: '11层白框坡顶电梯公寓',
    x: 62,
    z: -24,
    labelY: 36,
    camOffset: { x: -26, y: 26, z: 30 },
    spawn: { x: 52, z: -24, yaw: -Math.PI / 2 },
    desc: '紧邻禾丰园东侧与停车场，实景航拍呈现规整大气的11层浅米白方格窗matrix立面，顶部饰以砖红檐线与深蓝灰坡屋顶。',
  },
  {
    id: 'b14-fh2',
    num: '14',
    name: '风华苑2幢',
    category: 'living',
    major: false,
    short: '10层公寓 · 毗邻篮球场',
    x: 62,
    z: 7,
    labelY: 34,
    camOffset: { x: -26, y: 24, z: 28 },
    spawn: { x: 51, z: 7, yaw: -Math.PI / 2 },
    desc: '与1幢南北对齐，下楼即达红蓝篮球场与禾丰园食堂，生活动线极为便利。',
  },
  {
    id: 'b15-fh3',
    num: '15',
    name: '风华苑3幢',
    category: 'living',
    major: false,
    short: '东西向10层公寓',
    x: 78,
    z: 22,
    labelY: 34,
    camOffset: { x: 0, y: 24, z: 32 },
    spawn: { x: 78, z: 10, yaw: 0 },
    desc: '位于风华苑生活组团南排西侧，南瞰标准足球场与绿荫跑道，采光通透。',
  },
  {
    id: 'b16-fh4',
    num: '16',
    name: '风华苑4幢',
    category: 'living',
    major: false,
    short: '10层公寓 · 庭院东侧',
    x: 96,
    z: 7,
    labelY: 34,
    camOffset: { x: 24, y: 24, z: 28 },
    spawn: { x: 85, z: 7, yaw: -Math.PI / 2 },
    desc: '围合出风华苑静谧花园中庭，周边遍布曲径步道、景观花坛与休憩连廊。',
  },
  {
    id: 'b17-fh5',
    num: '17',
    name: '风华苑5幢',
    category: 'living',
    major: true,
    short: '风华苑核心11层公寓',
    x: 96,
    z: -24,
    labelY: 36,
    camOffset: { x: 26, y: 30, z: 32 },
    spawn: { x: 85, z: -24, yaw: -Math.PI / 2 },
    desc: '处于风华苑组团中心位置，北望北侧商业湖泊，西邻室外运动球场，配备电梯与一站式学生社区空间。',
  },
  {
    id: 'b18-fh6',
    num: '18',
    name: '风华苑6幢',
    category: 'living',
    major: false,
    short: '东西向10层公寓 · 俯瞰足球场',
    x: 116,
    z: 22,
    labelY: 34,
    camOffset: { x: 18, y: 24, z: 32 },
    spawn: { x: 116, z: 10, yaw: 0 },
    desc: '与足球场隔路相望，站在阳台即可将400米红跑道与绿茵场尽收眼底。',
  },
  {
    id: 'b19-fh7',
    num: '19',
    name: '风华苑7幢',
    category: 'living',
    major: false,
    short: '东侧10层公寓',
    x: 136,
    z: 7,
    labelY: 34,
    camOffset: { x: 28, y: 24, z: 24 },
    spawn: { x: 124, z: 7, yaw: -Math.PI / 2 },
    desc: '位于校园东南侧安静组团，紧邻小区环形步道与林荫绿带。',
  },
  {
    id: 'b20-fh8',
    num: '20',
    name: '风华苑8幢',
    category: 'living',
    major: false,
    short: '东北侧11层公寓',
    x: 136,
    z: -22,
    labelY: 36,
    camOffset: { x: 28, y: 26, z: -24 },
    spawn: { x: 124, z: -22, yaw: -Math.PI / 2 },
    desc: '靠近商业湖东岸与户外活动场，视野开阔，风景优美。',
  },
  {
    id: 'b21-comm-a',
    num: '21',
    name: '商业楼A',
    category: 'commercial',
    major: false,
    short: '北湖畔现代商业综合楼',
    x: 74,
    z: -94,
    labelY: 16,
    camOffset: { x: -16, y: 20, z: 34 },
    spawn: { x: 74, z: -83, yaw: 0 },
    desc: '坐落于校园东北侧大湖对岸，通过白色湖畔景观桥与宿舍区相连，承担校园超市、文创咖啡与生活服务配套。',
  },
  {
    id: 'b22-comm-b',
    num: '22',
    name: '商业楼B',
    category: 'commercial',
    major: false,
    short: '北湖东侧商业配套楼',
    x: 112,
    z: -94,
    labelY: 16,
    camOffset: { x: 18, y: 20, z: 34 },
    spawn: { x: 112, z: -83, yaw: 0 },
    desc: '与商业楼A并肩面朝北侧碧蓝景观湖，深灰坡屋顶与落地玻璃窗兼具实用性与湖滨休闲氛围。',
  },
  {
    id: 'b23-football',
    num: '23',
    name: '足球场',
    category: 'sports',
    major: true,
    short: '标准400m红色塑胶跑道 · 绿茵足球场',
    x: 112,
    z: 56,
    labelY: 12,
    camOffset: { x: 26, y: 40, z: 54 },
    spawn: { x: 74, z: 56, yaw: -Math.PI / 2 },
    desc: '紧挨体育馆东侧的标准田径运动场，鲜亮红跑道环绕翠绿草坪足球场，四角矗立夜间高杆照明灯，清晨与傍晚充满青春活力。',
  },
];

// Cinematic guided tour itinerary
export const TOUR_STOPS = [
  { id: 'north-entrance', pos: [-216, 48, 4.5], target: [-20, 8, 6], duration: 6.2 },
  { id: 'west-entrance', pos: [-20, 26, 128], target: [-20, 5, 22], duration: 5.5 },
  { id: 'b10-library', pos: [14, 28, 42], target: [-20, 8, 12], duration: 6.0 },
  { id: 'b6-yunsheng', pos: [-168, 30, -68], target: [-130, 7, -30], duration: 5.4 },
  { id: 'b5-mingli-e', pos: [-152, 34, 96], target: [-110, 8, 46], duration: 5.8 },
  { id: 'b7-xingzhi', pos: [-112, 28, 16], target: [-98, 7, -34], duration: 5.6 },
  { id: 'b11-meizhuang', pos: [-38, 18, -14], target: [-60, 4, -38], duration: 5.0 },
  { id: 'b12-hefeng', pos: [0, 24, -4], target: [34, 7, -22], duration: 5.8 },
  { id: 'b17-fh5', pos: [44, 42, -72], target: [96, 14, -6], duration: 6.0 },
  { id: 'b21-comm-a', pos: [52, 26, -54], target: [92, 5, -94], duration: 5.2 },
  { id: 'b9-gym', pos: [26, 36, 108], target: [34, 8, 56], duration: 5.2 },
  { id: 'b23-football', pos: [152, 46, 108], target: [110, 2, 54], duration: 5.8 },
];

// Solid collision AABBs matching exact building footprints so the player character never walks through walls
export const COLLIDERS = [
  // 明理楼 D, C, B, A, E
  { minX: -151, maxX: -139, minZ: 38, maxZ: 74 },
  { minX: -131, maxX: -119, minZ: 38, maxZ: 74 },
  { minX: -110, maxX: -98, minZ: 38, maxZ: 74 },
  { minX: -90, maxX: -78, minZ: 38, maxZ: 74 },
  { minX: -151, maxX: -78, minZ: 28, maxZ: 40 },
  // 韵升楼 (approx L-arms)
  { minX: -148, maxX: -124, minZ: -50, maxZ: -41 },
  { minX: -148, maxX: -138, minZ: -48, maxZ: -22 },
  // 行知楼 (approx U-arms)
  { minX: -110, maxX: -72, minZ: -48, maxZ: -38 },
  { minX: -110, maxX: -99, minZ: -42, maxZ: -21 },
  { minX: -83, maxX: -72, minZ: -42, maxZ: -21 },
  // 立德楼 (outer walls)
  { minX: -66, maxX: -42, minZ: 42, maxZ: 70 },
  // 体育馆
  { minX: 3, maxX: 65, minZ: 39, maxZ: 77 },
  // 鼎堂-图书馆
  { minX: -49.0, maxX: 9.0, minZ: -6.8, maxZ: 34.6 },
  // 梅庄
  { minX: -67, maxX: -53, minZ: -44, maxZ: -32 },
  // 禾丰园
  { minX: 23, maxX: 45, minZ: -37, maxZ: -7 },
  // 风华苑 1-8 幢
  { minX: 56, maxX: 68, minZ: -39, maxZ: -9 },
  { minX: 56, maxX: 68, minZ: -4, maxZ: 18 },
  { minX: 67, maxX: 89, minZ: 16, maxZ: 28 },
  { minX: 90, maxX: 102, minZ: -4, maxZ: 18 },
  { minX: 90, maxX: 102, minZ: -36, maxZ: -12 },
  { minX: 105, maxX: 127, minZ: 16, maxZ: 28 },
  { minX: 130, maxX: 142, minZ: -4, maxZ: 18 },
  { minX: 130, maxX: 142, minZ: -35, maxZ: -9 },
  // 商业楼 A / B
  { minX: 60, maxX: 88, minZ: -100, maxZ: -88 },
  { minX: 98, maxX: 126, minZ: -100, maxZ: -88 },
];

// Ground & bridge elevation query (so character walks smoothly up white bridges!)
export function getGroundHeight(x, z) {
  // White straight bridge crossing north commercial lake (x ≈ 52, z ∈ [-84, -46])
  if (Math.abs(x - 52) < 4.0 && z > -86 && z < -46) {
    const t = (z + 86) / 40;
    return Math.sin(t * Math.PI) * 1.45 + 0.25;
  }
  // White bridge from Library east moat to Canteen/Courts (z ≈ -8, x ∈ [-6, 16])
  if (Math.abs(z - (-8)) < 3.6 && x > -8 && x < 18) {
    const t = (x + 8) / 26;
    return Math.sin(t * Math.PI) * 1.2 + 0.22;
  }
  // West bridge crossing Library west moat (z ≈ 12, x ∈ [-54, -36])
  if (Math.abs(z - 12) < 3.6 && x > -56 && x < -36) {
    const t = (x + 56) / 20;
    return Math.sin(t * Math.PI) * 1.0 + 0.22;
  }
  // Central ecological wetland garden arched footbridges!
  if (Math.abs(x - (-102)) < 3.6 && z > 1 && z < 12) {
    const t = (z - 1) / 11;
    return Math.sin(t * Math.PI) * 1.35 + 0.2;
  }
  if (Math.abs(x - (-74)) < 3.6 && z > 3 && z < 15) {
    const t = (z - 3) / 12;
    return Math.sin(t * Math.PI) * 1.2 + 0.2;
  }
  // Library raised podium steps
  if (x > -42 && x < 2 && z > -6 && z < 35) return 0.35;
  return 0.08;
}

// Shuttle loop uses the wide perimeter municipal road, not the ceremonial
// west plaza. This keeps the gate → fountain → library axis clear at all times
// (the previous inner loop could park the bus directly in front of spawn).
export const SHUTTLE_WAYPOINTS = [
  [-166, 102],
  [166, 102],
  [166, -113],
  [-166, -113],
];

// Simple minimap building rects matching exact map layout (normalized in minimap.js)
export const MINIMAP_BUILDINGS = [
  { x: -145, z: 56, w: 12, d: 36, color: '#647082' }, // 4
  { x: -125, z: 56, w: 12, d: 36, color: '#647082' }, // 3
  { x: -104, z: 56, w: 12, d: 36, color: '#647082' }, // 2
  { x: -84, z: 56, w: 12, d: 36, color: '#647082' }, // 1
  { x: -115, z: 34, w: 72, d: 11, color: '#536073' }, // 5
  { x: -135, z: -36, w: 26, d: 28, color: '#647082' }, // 6
  { x: -91, z: -34, w: 38, d: 28, color: '#647082' }, // 7
  { x: -54, z: 56, w: 24, d: 28, color: '#58667a' }, // 8
  { x: 34, z: 58, w: 62, d: 38, color: '#455166' }, // 9
  { x: -20, z: 14, w: 36, d: 34, color: '#39465e' }, // 10
  { x: -60, z: -38, w: 14, d: 12, color: '#786e66' }, // 11
  { x: 34, z: -22, w: 22, d: 30, color: '#8f9aa8' }, // 12
  { x: 62, z: -24, w: 12, d: 30, color: '#707884' }, // 13
  { x: 62, z: 7, w: 12, d: 22, color: '#707884' }, // 14
  { x: 78, z: 22, w: 22, d: 11, color: '#707884' }, // 15
  { x: 96, z: 7, w: 12, d: 22, color: '#707884' }, // 16
  { x: 96, z: -24, w: 12, d: 24, color: '#707884' }, // 17
  { x: 116, z: 22, w: 22, d: 11, color: '#707884' }, // 18
  { x: 136, z: 7, w: 12, d: 22, color: '#707884' }, // 19
  { x: 136, z: -22, w: 12, d: 26, color: '#707884' }, // 20
  { x: 74, z: -94, w: 28, d: 12, color: '#5c6a7d' }, // 21
  { x: 112, z: -94, w: 28, d: 12, color: '#5c6a7d' }, // 22
];
