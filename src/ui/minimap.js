import { MINIMAP_BUILDINGS } from '../data/campusData.js';

const MAP_MIN_X = -170;
const MAP_MAX_X = 160;
const MAP_MIN_Z = -114;
const MAP_MAX_Z = 102;

export function setupMinimap(canvas, onTeleport) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;

  const toCanvas = (x, z) => [
    ((x - MAP_MIN_X) / (MAP_MAX_X - MAP_MIN_X)) * w,
    ((z - MAP_MIN_Z) / (MAP_MAX_Z - MAP_MIN_Z)) * h,
  ];
  const toWorld = (cx, cy) => [
    MAP_MIN_X + (cx / w) * (MAP_MAX_X - MAP_MIN_X),
    MAP_MIN_Z + (cy / h) * (MAP_MAX_Z - MAP_MIN_Z),
  ];

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = ((e.clientX - rect.left) / rect.width) * w;
    const cy = ((e.clientY - rect.top) / rect.height) * h;
    onTeleport(...toWorld(cx, cy));
  });

  const draw = (pos, yaw, isNight = false) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isNight ? '#16202a' : '#eef1ec';
    ctx.fillRect(0, 0, w, h);

    // Exact stepped campus green polygon (matches Map Image 1!)
    ctx.fillStyle = isNight ? '#213a26' : '#7cb855';
    ctx.beginPath();
    ctx.moveTo(...toCanvas(-162, -62));
    ctx.lineTo(...toCanvas(0, -62));
    ctx.lineTo(...toCanvas(36, -108));
    ctx.lineTo(...toCanvas(150, -108));
    ctx.lineTo(...toCanvas(150, 90));
    ctx.lineTo(...toCanvas(-162, 90));
    ctx.closePath();
    ctx.fill();

    // Central ecological wetland garden corridor (mostly lush green lawns + narrow winding stream + white paths!)
    ctx.fillStyle = isNight ? '#1e3a28' : '#78b856';
    const [gx1, gz1] = toCanvas(-146, -12);
    const [gx2, gz2] = toCanvas(-48, 21);
    ctx.fillRect(gx1, gz1, gx2 - gx1, gz2 - gz1);

    // Entrance mirror pool
    ctx.fillStyle = isNight ? '#155070' : '#35a3cf';
    const [ep1, epz1] = toCanvas(-144, -3.5);
    const [ep2, epz2] = toCanvas(-132, 12.5);
    ctx.fillRect(ep1, epz1, ep2 - ep1, epz2 - epz1);

    // Narrow organic S-curved wetland stream
    ctx.strokeStyle = isNight ? '#2c5c58' : '#589b8e';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(...toCanvas(-130, 6));
    ctx.bezierCurveTo(...toCanvas(-112, 1), ...toCanvas(-86, 13), ...toCanvas(-48, 7));
    ctx.stroke();

    // Sweeping white garden paths
    ctx.strokeStyle = isNight ? '#9ca8b0' : '#f4f2ea';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(...toCanvas(-130, -6));
    ctx.bezierCurveTo(...toCanvas(-104, 4), ...toCanvas(-76, -7), ...toCanvas(-48, 0));
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(...toCanvas(-130, 16));
    ctx.bezierCurveTo(...toCanvas(-100, 10), ...toCanvas(-74, 17), ...toCanvas(-48, 12));
    ctx.stroke();

    // Blue waterways (Library moat & upper commercial lake)
    ctx.fillStyle = isNight ? '#125078' : '#2b95c4';
    const [mx1, mz1] = toCanvas(-48, -36);
    const [mx2, mz2] = toCanvas(14, 34);
    ctx.fillRect(mx1, mz1, mx2 - mx1, mz2 - mz1);
    const [nx1, nz1] = toCanvas(44, -86);
    const [nx2, nz2] = toCanvas(142, -54);
    ctx.fillRect(nx1, nz1, nx2 - nx1, nz2 - nz1);

    // West entrance plaza
    ctx.fillStyle = isNight ? '#58544b' : '#ebe6db';
    const [px1, pz1] = toCanvas(-42, 38);
    const [px2, pz2] = toCanvas(2, 90);
    ctx.fillRect(px1, pz1, px2 - px1, pz2 - pz1);

    // Red football stadium (23)
    const [sx, sz] = toCanvas(112, 56);
    ctx.fillStyle = '#c8584d';
    ctx.beginPath();
    ctx.roundRect(sx - 20, sz - 14, 40, 28, 12);
    ctx.fill();
    ctx.fillStyle = '#52a850';
    ctx.beginPath();
    ctx.roundRect(sx - 14, sz - 9, 28, 18, 7);
    ctx.fill();

    // Buildings matching map image
    MINIMAP_BUILDINGS.forEach((b) => {
      const [bx, bz] = toCanvas(b.x, b.z);
      const bw = Math.max(4, (b.w / (MAP_MAX_X - MAP_MIN_X)) * w);
      const bd = Math.max(3, (b.d / (MAP_MAX_Z - MAP_MIN_Z)) * h);
      ctx.fillStyle = b.color;
      ctx.fillRect(bx - bw / 2, bz - bd / 2, bw, bd);
    });

    // Gate labels
    ctx.fillStyle = isNight ? '#f4be66' : '#1b364f';
    ctx.font = '700 8px sans-serif';
    ctx.fillText('北入口', 2, 79);
    ctx.fillText('西入口', 82, h - 2);

    // Live player arrow/cone
    const [cx, cz] = toCanvas(pos.x, pos.z);
    const dirX = Math.sin(yaw);
    const dirZ = Math.cos(yaw);
    const ang = Math.atan2(dirZ, dirX);
    ctx.fillStyle = isNight ? 'rgba(245, 190, 80, 0.35)' : 'rgba(43, 84, 133, 0.28)';
    ctx.beginPath();
    ctx.moveTo(cx, cz);
    ctx.arc(cx, cz, 16, ang - 0.52, ang + 0.52);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#e04f3d';
    ctx.beginPath();
    ctx.arc(cx, cz, 3.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  };

  return { draw };
}
