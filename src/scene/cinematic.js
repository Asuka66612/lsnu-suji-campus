import * as THREE from 'three';

/**
 * Cine drone camera (v3):
 * Five separately composed drone shots — an approach through the west gate,
 * a front arc around the library, a north-lake glide past canteen/dorms, a
 * slow garden stream skim, and a rising pull-back over the golden plaza.
 *
 * Each chapter has its own position + look-at Catmull-Rom spline, sampled at
 * constant arc-length speed. Hard cuts between chapters are intentional
 * (film shots); within a chapter the camera never teleports. Seeking is exact
 * and works for every chapter. All paths were checked against the campus
 * collision boxes, tree canopies and gateway.
 */

const SHOT_DEFS = [
  {
    title: '西入口 · 银杏迎宾',
    sub: '沿礼仪中轴穿过西大门，金色林荫夹道推向鼎堂图书馆',
    duration: 14,
    fov: 42,
    pos: [
      [-24, 4.8, 122], [-24, 4.9, 106], [-24, 5.1, 90], [-26.5, 7.6, 82],
      [-31, 10.8, 68], [-35, 11.8, 58],
    ],
    target: [
      [-20, 7.8, 14], [-20, 8.3, 14.2], [-20, 8.8, 14.5], [-20, 9.1, 15],
      [-20, 9.2, 15.3], [-20, 9.2, 15.6],
    ],
  },
  {
    title: '鼎堂图书馆 · 立面巡礼',
    sub: '沿南广场缓缓横移，完整展开四层银白叠板与通高玻璃中庭',
    duration: 15,
    fov: 48,
    pos: [
      [-43, 14.5, 64], [-39, 15.5, 74], [-27, 16.2, 80], [-13, 16.5, 79],
      [-3, 16.8, 70], [-2, 17.0, 56],
    ],
    target: [
      [-20, 8.5, 16], [-20, 8.8, 16], [-20, 9.0, 16], [-20, 9.2, 16],
      [-20, 9.2, 16], [-20, 9.1, 15.5],
    ],
  },
  {
    title: '北湖生活区 · 湖畔航拍',
    sub: '掠过禾丰园与北湖水面，远眺风华苑公寓和大学城天际线',
    duration: 13,
    fov: 50,
    pos: [
      [-4, 32, -34], [30, 34, -78], [68, 36, -104], [108, 37, -108],
      [145, 38, -98], [168, 40, -78],
    ],
    target: [
      [32, 5, -18], [38, 5, -20], [58, 3, -40], [86, 6, -30],
      [108, 8, -12], [124, 8, 5],
    ],
  },
  {
    title: '中央理水花园 · 低空穿行',
    sub: '从北入口镜面池出发，沿蜿蜒溪流、石桥与两岸树冠平稳滑行',
    duration: 16,
    fov: 44,
    pos: [
      [-150, 11.0, 4.5], [-138, 10.5, 4.5], [-124, 10.2, 8.5], [-108, 10.2, 10.0],
      [-92, 10.4, 10.2], [-76, 10.6, 10.3], [-60, 11.0, 9.8],
    ],
    target: [
      [-105, 3.5, 7], [-102, 3.5, 7.5], [-97, 3.5, 8.5], [-90, 3.5, 9.5],
      [-84, 3.5, 10], [-70, 4.5, 11], [-28, 8, 16],
    ],
  },
  {
    title: '银杏广场 · 全景回望',
    sub: '拉升越过金色广场与西大门，在完整天际线中收束本片',
    duration: 15,
    fov: 48,
    pos: [
      [-45, 15, 43], [-44, 16.5, 58], [-34, 19, 74], [-26, 21, 90],
      [-21, 24, 108], [-14, 31, 128], [-6, 40, 148],
    ],
    target: [
      [-20, 8.5, 14], [-20, 8.5, 14.1], [-20, 8.2, 14.2], [-20, 8, 14.2],
      [-18, 7, 12.5], [-12, 6, 10.3], [-6, 6, 8],
    ],
  },
];

function fmt(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export function createCinematicCamera({ camera, onExit, refreshIcons }) {
  let cursor = 0;
  const chapters = SHOT_DEFS.map((def, index) => {
    const posCurve = new THREE.CatmullRomCurve3(
      def.pos.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5
    );
    const targetCurve = new THREE.CatmullRomCurve3(
      def.target.map((p) => new THREE.Vector3(...p)), false, 'centripetal', 0.5
    );
    const chapter = {
      ...def, index, posCurve, targetCurve,
      t0: cursor, t1: cursor + def.duration,
    };
    cursor += def.duration;
    return chapter;
  });
  const totalDuration = cursor;

  const ui = {
    bar: document.getElementById('cine-bar'),
    idx: document.getElementById('cine-chapter-index'),
    title: document.getElementById('cine-chapter-title'),
    sub: document.getElementById('cine-chapter-sub'),
    progress: document.getElementById('cine-progress'),
    time: document.getElementById('cine-time'),
    play: document.getElementById('cine-play'),
    prev: document.getElementById('cine-prev'),
    next: document.getElementById('cine-next'),
    exit: document.getElementById('cine-exit'),
    speed: document.getElementById('cine-speed'),
    slate: document.getElementById('cine-slate'),
  };

  let active = false;
  let playing = true;
  let time = 0;
  let speed = 1;
  let chapterIndex = -1;
  let fov = 50;

  const pos = new THREE.Vector3();
  const look = new THREE.Vector3();

  const setPlayIcon = () => {
    if (!ui.play) return;
    ui.play.innerHTML = `<span class="icon-slot" data-icon="${playing ? 'pause' : 'play'}"></span>`;
    refreshIcons?.();
    ui.play.setAttribute('aria-label', playing ? '暂停' : '播放');
  };

  const chapterForTime = (t) => {
    const clamped = THREE.MathUtils.clamp(t, 0, totalDuration - 0.0001);
    for (let i = chapters.length - 1; i >= 0; i--) {
      if (clamped >= chapters[i].t0) return chapters[i];
    }
    return chapters[0];
  };

  const updateUI = () => {
    if (!ui.bar) return;
    const ch = chapterForTime(time);
    if (ch.index !== chapterIndex) {
      chapterIndex = ch.index;
      ui.idx.textContent = `${String(ch.index + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
      ui.title.textContent = ch.title;
      ui.sub.textContent = ch.sub;
      if (ui.slate) ui.slate.innerHTML = `<span>SUJI CAMPUS</span><b>${ch.title}</b>`;
    }
    if (ui.progress) ui.progress.value = String(Math.round((time / totalDuration) * 1000));
    if (ui.time) ui.time.textContent = `${fmt(time)} / ${fmt(totalDuration)}`;
    if (ui.speed) {
      ui.speed.textContent = `${speed}×`;
      ui.speed.setAttribute('aria-label', `播放速度 ${speed} 倍`);
    }
  };

  const evaluate = (t, { snapFov = false } = {}) => {
    const ch = chapterForTime(t);
    const local = THREE.MathUtils.clamp((t - ch.t0) / ch.duration, 0, 0.99999);
    ch.posCurve.getPointAt(local, pos);
    ch.targetCurve.getPointAt(local, look);
    // Organic drone float; kept small so the composition stays intentional.
    pos.x += Math.sin(t * 0.48 + 0.8) * 0.028;
    pos.y += Math.sin(t * 0.61) * 0.024;
    camera.position.copy(pos);
    camera.lookAt(look);
    camera.rotateZ(Math.sin(t * 0.33) * 0.004);
    if (snapFov) fov = ch.fov;
    else fov += (ch.fov - fov) * 0.045;
    if (Math.abs(camera.fov - fov) > 0.005) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return ch;
  };

  const enter = () => {
    active = true;
    playing = true;
    time = 0;
    fov = chapters[0].fov;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    chapterIndex = -1;
    setPlayIcon();
    evaluate(0, { snapFov: true });
    updateUI();
    if (ui.bar) ui.bar.classList.remove('hidden');
    if (ui.slate) ui.slate.classList.add('show');
  };

  const leave = () => {
    active = false;
    if (ui.bar) ui.bar.classList.add('hidden');
    if (ui.slate) ui.slate.classList.remove('show');
  };

  const seek = (seconds) => {
    time = THREE.MathUtils.clamp(seconds, 0, totalDuration - 0.001);
    if (active) {
      evaluate(time, { snapFov: true });
      updateUI();
    }
  };

  const jumpChapter = (idx) => {
    const c = chapters[((idx % chapters.length) + chapters.length) % chapters.length];
    seek(c.t0 + 0.001);
  };
  const nextChapter = () => {
    const ch = chapterForTime(time);
    jumpChapter(time - ch.t0 > 1.0 ? ch.index + 1 : ch.index);
  };
  const prevChapter = () => {
    const ch = chapterForTime(time);
    jumpChapter(time - ch.t0 > 2.4 ? ch.index : ch.index - 1);
  };
  const toggle = () => {
    playing = !playing;
    setPlayIcon();
  };
  const setSpeed = (nextSpeed) => {
    speed = nextSpeed;
    updateUI();
  };

  if (ui.bar) {
    ui.play?.addEventListener('click', toggle);
    ui.exit?.addEventListener('click', () => onExit?.());
    ui.prev?.addEventListener('click', prevChapter);
    ui.next?.addEventListener('click', nextChapter);
    ui.progress?.addEventListener('input', (e) => seek((Number(e.target.value) / 1000) * totalDuration));
    ui.speed?.addEventListener('click', () => {
      const order = [0.5, 1, 1.5, 2];
      setSpeed(order[(order.indexOf(speed) + 1) % order.length]);
    });
    ui.bar.addEventListener('pointerdown', (e) => e.stopPropagation());
  }

  const update = (dt) => {
    if (!active) return;
    if (playing) {
      time += Math.min(dt, 0.1) * speed;
      if (time >= totalDuration) time -= totalDuration;
    }
    evaluate(time);
    if (ui.slate) ui.slate.classList.add('show');
    if (ui.bar) ui.bar.classList.remove('hidden');
    updateUI();
  };

  return {
    enter, leave, update, toggle, seek, nextChapter, prevChapter, setSpeed,
    get active() { return active; },
    get playing() { return playing; },
    get time() { return time; },
    get total() { return totalDuration; },
    get chapters() { return chapters.map(({ title, sub, duration, t0, t1, fov }) => ({ title, sub, duration, t0, t1, fov })); },
    get speed() { return speed; },
    getState: () => {
      const ch = chapterForTime(time);
      return {
        active, playing, speed, time, total: totalDuration,
        chapterIndex: ch.index, chapterTitle: ch.title,
        camera: camera.position.toArray().map((v) => Math.round(v * 10) / 10),
        fov: Math.round(camera.fov * 10) / 10,
      };
    },
  };
}
