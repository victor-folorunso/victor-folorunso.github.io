/*
  The 3D world behind the home page.

  A dusk sea of floating islands. Scrolling flies the camera from stop to
  stop, one stop per section of the page:

    0     hero      a living, iridescent blob over the water
    1-5   journey   idea to launch, one small island each: a person with a
                    light bulb, a sketch on an easel, blocks building a
                    phone, a rocket lifting off, gears and growing bars
    6     apps      a row of phones, one per app
    7     websites  browser windows with each site's screenshot
    8-13  stack     a tower of layers, one stop each: the layer opens into a
                    glass case with a small scene inside (screens, a gate,
                    locked tables, coins into a safe, a flow, green checks)
    14    how       a lighthouse sweeping the dark (checking, not trusting)
    15    contact   sunrise over the sea

  Hidden on far floating islands: a dinosaur and a cottage (photo gallery).

  The page text is ordinary HTML on top of this canvas; nothing here is
  needed to read the site. home.js decides whether to load this file at all
  (WebGL2, no reduced motion, no Save-Data) and feeds it the scroll progress.
*/

import * as THREE from 'three';

/* ---------- shared GLSL ---------- */

// Simplex 3D noise, Ashima Arts / Stefan Gustavson (MIT).
const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+10.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.5-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 105.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
`;

/* ---------- moods of the sky, one per stop ---------- */

const PRESETS = {
  dusk: {
    top: '#0a0f2a', hor: '#8f553c', fog: '#291e2d', deep: '#070b16',
    sun: [0.42, 0.07, -1], sunCol: '#ffb27a', sunAmt: 0.85, stars: 0.12,
    hemiSky: '#c99a86', hemiGround: '#18141f', hemiInt: 1.1,
    dirCol: '#ffb27a', dirInt: 2.2, env: 0.55, fogD: 0.016,
  },
  twilight: {
    top: '#0a0e26', hor: '#7c4f66', fog: '#251f36', deep: '#0a1020',
    sun: [0.6, 0.03, -1], sunCol: '#ff9a6a', sunAmt: 0.7, stars: 0.4,
    hemiSky: '#9a7fa0', hemiGround: '#14121e', hemiInt: 0.95,
    dirCol: '#ff9f7a', dirInt: 1.6, env: 0.45, fogD: 0.016,
  },
  evening: {
    top: '#070b1f', hor: '#4a4478', fog: '#1b1c33', deep: '#080d1c',
    sun: [-0.7, -0.02, -1], sunCol: '#c48aa8', sunAmt: 0.35, stars: 0.7,
    hemiSky: '#7f86c0', hemiGround: '#11121c', hemiInt: 0.9,
    dirCol: '#a9b2ff', dirInt: 1.1, env: 0.35, fogD: 0.017,
  },
  night: {
    top: '#03050d', hor: '#1d2547', fog: '#0f1328', deep: '#060a16',
    sun: [0.35, 0.32, -1], sunCol: '#aebcff', sunAmt: 0.3, stars: 1,
    hemiSky: '#5f6fae', hemiGround: '#0b0c14', hemiInt: 0.85,
    dirCol: '#9fb0ff', dirInt: 1.0, env: 0.25, fogD: 0.015,
  },
  dawn: {
    top: '#1b2a58', hor: '#f0a868', fog: '#5b4555', deep: '#152036',
    sun: [0, 0.05, -1], sunCol: '#ffc48a', sunAmt: 1.4, stars: 0.05,
    hemiSky: '#f2c2a0', hemiGround: '#2a2230', hemiInt: 1.2,
    dirCol: '#ffc890', dirInt: 2.4, env: 0.6, fogD: 0.013,
  },
};

// The same stops by day, for the light theme: morning, noon, golden hour, sunrise.
const DAY = {
  dusk: {
    top: '#3d97d6', hor: '#ffd49a', fog: '#efd6b4', deep: '#1f7f98',
    sun: [0.42, 0.12, -1], sunCol: '#ffd9a0', sunAmt: 0.6,
    hemiSky: '#fff1dc', hemiGround: '#8a8a86', hemiInt: 2.2,
    dirCol: '#ffe2b8', dirInt: 3.0, env: 0.8, fogD: 0.011,
  },
  twilight: {
    top: '#1f86d2', hor: '#bfe3f2', fog: '#b5dbea', deep: '#16809e',
    sun: [0.6, 0.45, -1], sunCol: '#fff0cf', sunAmt: 0.4,
    hemiSky: '#f3f8ff', hemiGround: '#87918f', hemiInt: 2.3,
    dirCol: '#fff3dc', dirInt: 3.0, env: 0.8, fogD: 0.011,
  },
  evening: {
    top: '#1c7fce', hor: '#cfe9f0', fog: '#bfdfe9', deep: '#147a9a',
    sun: [-0.7, 0.4, -1], sunCol: '#fff0cf', sunAmt: 0.4,
    hemiSky: '#f3f8ff', hemiGround: '#87918f', hemiInt: 2.2,
    dirCol: '#fff3dc', dirInt: 2.8, env: 0.75, fogD: 0.012,
  },
  night: {
    top: '#3f86c6', hor: '#ffbf85', fog: '#eec39c', deep: '#1f6f8c',
    sun: [0.35, 0.16, -1], sunCol: '#ffd09a', sunAmt: 0.55,
    hemiSky: '#ffe9d2', hemiGround: '#857c78', hemiInt: 2.0,
    dirCol: '#ffd8a8', dirInt: 2.7, env: 0.7, fogD: 0.011,
  },
  dawn: {
    top: '#5aa6da', hor: '#ffc98c', fog: '#f8cfa0', deep: '#2f8296',
    sun: [0, 0.06, -1], sunCol: '#ffe0b0', sunAmt: 0.8,
    hemiSky: '#ffeedd', hemiGround: '#8d827c', hemiInt: 2.2,
    dirCol: '#ffdcae', dirInt: 3.0, env: 0.8, fogD: 0.009,
  },
};

/* ---------- camera stops ---------- */

// side: how much of the room to the right of the text panel the scene moves
// into (1 = centred in that room, 0 = centred on the screen). The room itself
// comes from the page: getTextEdge() says where the words end.
// The journey's five islands (x, island height, z), between the blob and the apps.
const STORY_AT = [[0.4, 1.6, -15], [1.6, 1.9, -24], [0.2, 1.6, -33], [1.8, 1.7, -42], [0.4, 1.9, -51]];
// phoneFar: on phones the camera stands this much further back, so the small scene fits above the text.
// The stack: each layer's height in the tower, and a close look into its glass case.
const SLAB_Y = (i) => 10.0 - i * 1.52;
const layerKey = (i) => ({ pos: [4.4, SLAB_Y(i) + 3.0, -134 + 5.25], tgt: [0, SLAB_Y(i) + 0.55, -134], side: 0.95, sky: 'night', phoneFar: 1.3 });
const storyKey = ([x, y, z], sky) => ({ pos: [x + 2.3, y + 3.3, z + 7.2], tgt: [x, y + 1.45, z], side: 1, sky, phoneFar: 1.55 });

// Everything after the journey sits this much further down the sea.
const KEYS = [
  { pos: [0, 3.7, 8.6], tgt: [0, 3.1, 0], side: 0.85, sky: 'dusk' },
  storyKey(STORY_AT[0], 'dusk'),
  storyKey(STORY_AT[1], 'dusk'),
  storyKey(STORY_AT[2], 'twilight'),
  storyKey(STORY_AT[3], 'twilight'),
  storyKey(STORY_AT[4], 'twilight'),
  { pos: [0, 4.3, -66.6], tgt: [0, 3.7, -76], side: 1, sky: 'twilight' },
  { pos: [1.5, 4.95, -94.8], tgt: [0, 4.2, -104], side: 1, sky: 'evening' },
  ...Array.from({ length: 6 }, (_, i) => layerKey(i)),
  { pos: [3.5, 6.5, -147], tgt: [-7, 3.6, -164], side: 0.85, sky: 'night' },
  { pos: [0, 3.4, -174], tgt: [0, 5.2, -246], side: 0, sky: 'dawn' },
];
// Stop numbers, by name.
const S = { story: 1, apps: 6, sites: 7, stack: 8, how: 14, contact: 15 };

// Easter eggs, on out-of-the-way floating islands: few will notice them.
// The dinosaur: top right of the lighthouse view. The cottage: up in the sky
// beside the last step of the journey. [x, z], island height, size.
const DINO_AT = [-8, -179], DINO_Y = 7, DINO_SCALE = 1.3;
const COTTAGE_AT = [-22, -86], COTTAGE_Y = 4.6, COTTAGE_SCALE = 1.4;

const AMBER = new THREE.Color('#e0a36a');

/* ---------- content shown in the world (mirrors the HTML) ---------- */

const APPS = [
  { id: 'contactsync', name: 'ContactSync', accent: '#7d9bff', label: 'Live' },
  { id: 'linking', name: 'LINKING', accent: '#e0a36a', label: 'Live' },
  { id: 'odd1out', name: 'Odd One Out', accent: '#FFD23F', label: 'Live' },
  { id: 'lineup', name: 'Lineup', accent: '#F0A848', label: 'In testing' },
  { id: 'waofe', name: 'WAOFE', accent: '#F07A2E', label: 'In testing' },
  { id: 'bitnook', name: 'Bitnook', accent: '#ffa94d', label: 'Concept' },
  { id: 'handharbor', name: 'Handharbor', accent: '#f2b544', label: 'Concept' },
  { id: 'cod', name: 'COD', accent: '#3dbe8b', label: 'Concept' },
  { id: 'waterfalls', name: 'Water Falls', accent: '#5fc4b8', label: 'Prototype' },
];

const SITES = [
  { name: 'Cladior', url: 'cladior.com', img: '/images/sites/cladior.jpg' },
  { name: 'Vantly', url: 'vantly.xyz', img: '/images/sites/vantly.jpg' },
  { name: 'Vi Studio', url: 'victor-folorunso.github.io/vi-studio', img: '/images/sites/vi-studio.jpg' },
];

const LAYERS = [
  ['Screens', 'Mobile and web'],
  ['Edge', 'Requests'],
  ['Data', 'Postgres'],
  ['Money', 'Payments'],
  ['Glue', 'Automation'],
  ['Proof', 'Testing'],
];

/* ---------- small helpers ---------- */

const lerp = (a, b, t) => a + (b - a) * t;
const damp = (dt, rate) => 1 - Math.exp(-dt * rate);

function rng(seed) {
  return () => {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Cheap deterministic noise for shaping geometry once, on the CPU.
const jn = (x, y, z) =>
  Math.sin(x * 1.9 + y * 1.3) * Math.cos(z * 1.7 - x * 0.6) * 0.6 +
  Math.sin(y * 2.7 + z * 1.1 + x * 0.4) * 0.4;

function roundedRect(w, h, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// A flat rounded rectangle whose UVs run 0..1 across it (ShapeGeometry's don't).
function screenGeometry(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 8);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}

function slabGeometry(w, h, r, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(roundedRect(w, h, r), {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 6,
  });
  g.translate(0, 0, -depth / 2);
  return g;
}

function loadImage(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function canvasTexture(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, ctx: c.getContext('2d'), tex };
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

const DISPLAY = '"Bricolage Grotesque", system-ui, sans-serif';
const BODY = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

/* ====================================================================== */

export async function createWorld(canvas, {
  tier = 'high', getProgress, onReady,
  getTextEdge = () => 0.5,   // where the page's words end, as a fraction of the width
  isFree = () => true,       // false when the pointer is over page content (text, links)
  onHover = () => {},        // (label | null): the thing under the pointer changed
  onPick = () => {},         // ({ href, newTab } | { layer }, say?): something was clicked
}) {
  const low = tier === 'low';

  const renderer = new THREE.WebGLRenderer({
    canvas, antialias: !low, powerPreference: 'high-performance', stencil: false,
  });
  const maxDpr = low ? 1 : Math.min(window.devicePixelRatio || 1, 1.75);
  let dpr = maxDpr;
  renderer.setPixelRatio(dpr);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x000000, 0.016);
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);

  /* ----- presets as live colour objects ----- */

  const live = (set) => Object.fromEntries(Object.entries(set).map(([k, p]) => [k, {
      ...p,
      top: new THREE.Color(p.top), hor: new THREE.Color(p.hor), fog: new THREE.Color(p.fog),
      deep: new THREE.Color(p.deep), sunCol: new THREE.Color(p.sunCol),
      hemiSky: new THREE.Color(p.hemiSky), hemiGround: new THREE.Color(p.hemiGround),
      dirCol: new THREE.Color(p.dirCol), sun: new THREE.Vector3(...p.sun).normalize(),
  }]));
  const presets = live(PRESETS), byDay = live(DAY);
  // How much of the day has come: 0 the dark theme, 1 the light one.
  const isLight = () => document.documentElement.dataset.theme === 'light';
  let day = isLight() ? 1 : 0;
  const tmpDay = new THREE.Color(), tmpSun = new THREE.Vector3();
  const cur = {
    top: new THREE.Color(), hor: new THREE.Color(), fog: new THREE.Color(), deep: new THREE.Color(),
    sunCol: new THREE.Color(), hemiSky: new THREE.Color(), hemiGround: new THREE.Color(),
    dirCol: new THREE.Color(), sun: new THREE.Vector3(),
    sunAmt: 1, stars: 0, hemiInt: 1, dirInt: 1, env: 0.5, fogD: 0.016,
  };
  const COLORS = ['top', 'hor', 'fog', 'deep', 'sunCol', 'hemiSky', 'hemiGround', 'dirCol'];
  const NUMS = ['sunAmt', 'stars', 'hemiInt', 'dirInt', 'env', 'fogD'];
  function mixPreset(a, b, t) {
    for (const k of COLORS) cur[k].lerpColors(a[k], b[k], t);
    for (const k of NUMS) cur[k] = lerp(a[k], b[k], t);
    cur.sun.lerpVectors(a.sun, b.sun, t).normalize();
  }
  function mixSky(ka, kb, t) {
    mixPreset(presets[ka], presets[kb], t);
    if (day <= 0) return;
    const a = byDay[ka], b = byDay[kb], q = day * day * (3 - 2 * day);
    for (const k of COLORS) cur[k].lerp(tmpDay.lerpColors(a[k], b[k], t), q);
    // The stars fade in the sky itself (uStars), so the comet still flies by day.
    for (const k of NUMS) if (k !== 'stars') cur[k] = lerp(cur[k], lerp(a[k], b[k], t), q);
    cur.sun.lerp(tmpSun.lerpVectors(a.sun, b.sun, t).normalize(), q).normalize();
  }
  mixSky('dusk', 'dusk', 0);

  const U = {
    uTime: { value: 0 },
    uTop: { value: cur.top }, uHor: { value: cur.hor }, uFogColor: { value: cur.fog },
    uDeep: { value: cur.deep }, uSunDir: { value: cur.sun }, uSunCol: { value: cur.sunCol },
    uSunAmt: { value: 1 }, uStars: { value: 0 }, uFogDensity: { value: 0.016 },
  };

  /* ----- lights ----- */

  const hemi = new THREE.HemisphereLight(0xffffff, 0x000000, 1);
  scene.add(hemi);
  const sunLight = new THREE.DirectionalLight(0xffffff, 1);
  scene.add(sunLight);

  /* ----- sky ----- */

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: U,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop, uHor, uFogColor, uSunCol, uSunDir;
      uniform float uSunAmt, uStars, uTime;
      varying vec3 vDir;
      float hash(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.zyx + 31.32);
        return fract((p.x + p.y) * p.z);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uFogColor, uHor, smoothstep(-0.02, 0.07, h));
        col = mix(col, uTop, smoothstep(0.03, 0.38, h));
        float s = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunCol * (pow(s, 1400.0) * 6.0 + pow(s, 60.0) * 0.4 + pow(s, 10.0) * 0.1) * uSunAmt;
        vec3 g = floor(d * 700.0);
        float r = hash(g);
        float st = smoothstep(0.9965, 1.0, r) * (0.55 + 0.45 * sin(uTime * 1.7 + r * 900.0));
        col += vec3(st) * uStars * 2.2 * smoothstep(0.03, 0.3, h);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 48, 24), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  // Reflections for the shiny things: the dusk sky, baked once.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 16), skyMat));
  const glowA = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), new THREE.MeshBasicMaterial({ color: '#ffb27a', side: THREE.DoubleSide }));
  glowA.position.set(-5, 2, -6); glowA.lookAt(0, 0, 0); envScene.add(glowA);
  const glowB = new THREE.Mesh(new THREE.PlaneGeometry(4, 4), new THREE.MeshBasicMaterial({ color: '#7d6bff', side: THREE.DoubleSide }));
  glowB.position.set(6, 4, 4); glowB.lookAt(0, 0, 0); envScene.add(glowB);
  const env = pmrem.fromScene(envScene, 0.03).texture;
  pmrem.dispose();
  scene.environment = env;

  /* ----- water ----- */

  const seg = low ? 140 : 260;
  const waterGeo = new THREE.PlaneGeometry(420, 420, seg, seg);
  waterGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(waterGeo, new THREE.ShaderMaterial({
    uniforms: U,
    fog: false,
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorld;
      ${NOISE}
      float wave(vec2 p) {
        return sin(p.x * 0.35 + uTime * 0.8) * 0.1
             + sin(p.y * 0.28 - uTime * 0.6) * 0.09
             + sin((p.x + p.y) * 0.6 + uTime * 1.3) * 0.04
             + snoise(vec3(p * 0.12, uTime * 0.15)) * 0.2;
      }
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        w.y += wave(w.xz);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uDeep, uHor, uTop, uSunCol, uSunDir, uFogColor;
      uniform float uFogDensity, uSunAmt;
      varying vec3 vWorld;
      void main() {
        vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
        if (n.y < 0.0) n = -n;
        vec3 v = normalize(cameraPosition - vWorld);
        float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
        vec3 r = reflect(-v, n);
        vec3 skyc = mix(uHor, uTop, clamp(r.y * 1.6, 0.0, 1.0));
        vec3 col = mix(uDeep, skyc * 0.7, 0.04 + 0.55 * fres);
        vec3 sd = normalize(uSunDir);
        col += uSunCol * pow(max(dot(r, sd), 0.0), 120.0) * 1.2 * uSunAmt;
        col += uDeep * max(dot(n, sd), 0.0) * 0.35;
        float dist = length(cameraPosition - vWorld);
        float f = 1.0 - exp(-uFogDensity * uFogDensity * dist * dist);
        col = mix(col, uFogColor, clamp(f, 0.0, 1.0));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  water.position.z = -90;
  water.frustumCulled = false;
  scene.add(water);

  /* ----- islands ----- */

  const islandMat = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.95, metalness: 0 });
  const treeGeo = new THREE.ConeGeometry(0.2, 0.75, 5);
  treeGeo.translate(0, 0.375, 0);
  const treeMat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 0.9 });

  const GRASS = [new THREE.Color('#3d6a58'), new THREE.Color('#5b7d4e')];
  const ROCK = [new THREE.Color('#5a4c49'), new THREE.Color('#2a2329')];
  const TREES = [new THREE.Color('#244a3c'), new THREE.Color('#2f5a3f'), new THREE.Color('#1d3a35'), new THREE.Color('#3b6a46')];

  function islandGeometry(r, seed) {
    const g = new THREE.IcosahedronGeometry(r, low ? 1 : 2);
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = jn(v.x * 0.9 + seed, v.y * 0.9, v.z * 0.9 + seed * 1.7);
      if (v.y >= -1e-4) {
        const k = 1 + n * 0.12;
        v.x *= k; v.z *= k;
        v.y = v.y * 0.26 + n * 0.08 * r;
      } else {
        const t = -v.y / r;
        const pinch = (1 - t * 0.7) * (1 + n * 0.15);
        v.x *= pinch; v.z *= pinch;
        v.y = -r * (0.25 + t * 1.5) * (1 + n * 0.18);
      }
      p.setXYZ(i, v.x, v.y, v.z);
    }
    const col = new Float32Array(p.count * 3);
    const c = new THREE.Color();
    for (let f = 0; f < p.count; f += 3) {
      const cy = (p.getY(f) + p.getY(f + 1) + p.getY(f + 2)) / 3;
      if (cy > r * 0.02) c.lerpColors(GRASS[0], GRASS[1], (jn(f * 0.37, seed, 1) + 1) * 0.4);
      else c.lerpColors(ROCK[0], ROCK[1], Math.min(1, -cy / (r * 1.6)));
      for (let k = 0; k < 3; k++) col.set([c.r, c.g, c.b], (f + k) * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }

  const floaters = []; // things that bob: { obj, baseY, phase, amp, spin }

  function addIsland(x, y, z, r, seed, rand, { trees = true, bob = true } = {}) {
    const group = new THREE.Group();
    group.position.set(x, y, z);
    group.add(new THREE.Mesh(islandGeometry(r, seed), islandMat));
    if (trees) {
      const count = Math.max(1, Math.floor(r * (low ? 1.2 : 2.4)));
      const inst = new THREE.InstancedMesh(treeGeo, treeMat, count);
      const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), pos = new THREE.Vector3();
      for (let i = 0; i < count; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * r * 0.55;
        const top = r * 0.26 * Math.sqrt(Math.max(0, 1 - (d / r) ** 2));
        pos.set(Math.cos(a) * d, top - 0.06, Math.sin(a) * d);
        const sc = 0.7 + rand() * 0.8;
        s.set(sc, sc * (0.9 + rand() * 0.5), sc);
        q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rand() * 6.28);
        inst.setMatrixAt(i, m.compose(pos, q, s));
        inst.setColorAt(i, TREES[Math.floor(rand() * TREES.length)]);
      }
      group.add(inst);
    }
    scene.add(group);
    if (bob) floaters.push({ obj: group, baseY: y, phase: rand() * 6.28, amp: 0.12 + rand() * 0.12, spin: (rand() - 0.5) * 0.04 });
    return group;
  }

  // Keep islands out of the camera's flight path.
  const pathPoints = [];
  {
    const tmp = new THREE.CatmullRomCurve3(KEYS.map((k) => new THREE.Vector3(...k.pos)), false, 'centripetal');
    for (let i = 0; i <= 80; i++) pathPoints.push(tmp.getPoint(i / 80));
    for (const k of KEYS) pathPoints.push(new THREE.Vector3(...k.tgt));
  }
  // A fixed island at the lower left of the sunrise view, framing the contact text.
  const SUNRISE_ISLE = [-7.8, 1.1, -190, 2.4];
  const reserved = [[SUNRISE_ISLE[0], SUNRISE_ISLE[2], SUNRISE_ISLE[3]], [DINO_AT[0], DINO_AT[1], 2.4], [COTTAGE_AT[0], COTTAGE_AT[1], 2.6], ...STORY_AT.map(([x, , z]) => [x, z, 2.4])];
  const clearOf = (x, z, r) =>
    pathPoints.every((p) => Math.hypot(p.x - x, p.z - z) > r + 4.5) &&
    reserved.every(([rx, rz, rr]) => Math.hypot(rx - x, rz - z) > r + rr + 1.5);

  addIsland(SUNRISE_ISLE[0], SUNRISE_ISLE[1], SUNRISE_ISLE[2], SUNRISE_ISLE[3], 61, rng(61));
  const rand = rng(7);
  const wanted = low ? 15 : 30;
  for (let tries = 0, made = 0; made < wanted && tries < 600; tries++) {
    const r = 0.9 + rand() * 2.1;
    const x = (rand() - 0.5) * 56;
    const z = 12 - rand() * 205;
    if (!clearOf(x, z, r)) continue;
    addIsland(x, 1.2 + rand() * 6.5, z, r, made * 3.1 + 1, rand);
    made++;
  }

  /* ----- stop 0: the blob ----- */

  const hero = new THREE.Group();
  hero.position.set(0, 3.1, 0);
  scene.add(hero);

  const blobU = {
    uAmp: { value: 0.16 }, uFreq: { value: 0.7 }, uPointer: { value: new THREE.Vector3(0, 0, 1) },
    uShift: { value: 0 }, // each poke rotates the colours one step (0..3)
  };
  const blobMat = low
    ? new THREE.MeshStandardMaterial({ roughness: 0.22, metalness: 0.35, envMapIntensity: 1.4 })
    : new THREE.MeshPhysicalMaterial({
      roughness: 0.1, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06,
      iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessMinimum: 120, iridescenceThicknessMaximum: 700,
      envMapIntensity: 2.2,
    });
  blobMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = U.uTime;
    Object.assign(shader.uniforms, blobU);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uTime, uAmp, uFreq;
        uniform vec3 uPointer;
        varying float vDisp;
        ${NOISE}
        float blobDisp(vec3 p) {
          vec3 q = p * uFreq;
          float n = snoise(q + vec3(0.0, uTime * 0.32, uTime * 0.18));
          n += 0.45 * snoise(q * 2.1 - vec3(uTime * 0.22));
          float bump = 0.55 * smoothstep(1.1, 0.0, distance(normalize(p), uPointer));
          return (n + bump) * uAmp;
        }
        vec3 blobPos(vec3 p) { return p + normalize(p) * blobDisp(p); }`)
      .replace('#include <beginnormal_vertex>', `
        vec3 bN = normalize(position);
        vec3 bT = normalize(cross(bN, abs(bN.y) < 0.99 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0)));
        vec3 bB = cross(bN, bT);
        vec3 bP0 = blobPos(position);
        vec3 bP1 = blobPos(position + bT * 0.01);
        vec3 bP2 = blobPos(position + bB * 0.01);
        vec3 objectNormal = normalize(cross(bP1 - bP0, bP2 - bP0));
        vDisp = blobDisp(position);
        #ifdef USE_TANGENT
          vec3 objectTangent = vec3(tangent.xyz);
        #endif`)
      .replace('#include <begin_vertex>', 'vec3 transformed = bP0;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uShift;
        varying float vDisp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bk = clamp(vDisp * 2.4 + 0.5, 0.0, 1.0);
        vec3 bGrad = mix(vec3(0.42, 0.28, 0.95), vec3(0.96, 0.62, 0.36), bk);
        bGrad = mix(bGrad, vec3(0.25, 0.78, 0.82), smoothstep(0.78, 1.0, bk) * 0.7);
        float bs = mod(uShift, 3.0);
        bGrad = bs < 1.0 ? mix(bGrad, bGrad.gbr, bs)
              : bs < 2.0 ? mix(bGrad.gbr, bGrad.brg, bs - 1.0)
              : mix(bGrad.brg, bGrad, bs - 2.0);
        diffuseColor.rgb *= bGrad;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += bGrad * 0.07;`);
  };
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, low ? 18 : 34), blobMat);
  hero.add(blob);

  // A soft halo behind it and rings on the water beneath it.
  {
    const { c, ctx, tex } = canvasTexture(256, 256);
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, 'rgba(255,190,130,0.55)');
    g.addColorStop(0.4, 'rgba(180,120,255,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    tex.needsUpdate = true;
    const halo = new THREE.Mesh(new THREE.PlaneGeometry(7, 7), new THREE.MeshBasicMaterial({
      map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
    }));
    halo.position.z = -1.6;
    hero.add(halo);
  }
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 1.74, 128),
      new THREE.MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(0, 0.35, 0);
    scene.add(ring);
    rings.push(ring);
  }

  /* ----- bursts: expanding rings for clicks and splashes ----- */

  const burstGeo = new THREE.RingGeometry(0.86, 1, 72);
  const bursts = [];
  function burst(pos, color, { flat = false, size = 1, life = 0.9, delay = 0 } = {}) {
    let b = bursts.find((x) => x.t >= x.life);
    if (!b && bursts.length < 12) {
      const m = new THREE.Mesh(burstGeo, new THREE.MeshBasicMaterial({
        transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false,
      }));
      m.visible = false;
      scene.add(m);
      b = { m, t: 1, life: 1 };
      bursts.push(b);
    }
    if (!b) b = bursts[0];
    b.m.material.color.set(color);
    b.m.position.copy(pos);
    Object.assign(b, { flat, size, life, t: -delay });
  }

  /* ----- a dinosaur, built from a handful of shapes ----- */

  // A tube that narrows from r0 to r1 along its curve (TubeGeometry's radius is fixed).
  function taperTube(points, r0, r1, tubular = 12, radial = 7) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    const g = new THREE.TubeGeometry(curve, tubular, 1, radial, false);
    const pos = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let ring = 0; ring <= tubular; ring++) {
      const t = ring / tubular;
      curve.getPointAt(t, c);
      const r = lerp(r0, r1, t);
      for (let j = 0; j <= radial; j++) {
        const idx = ring * (radial + 1) + j;
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(r).add(c);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    g.computeVertexNormals();
    return g;
  }

  addIsland(DINO_AT[0], DINO_Y, DINO_AT[1], 2.1 * DINO_SCALE, 17, rng(17), { trees: false, bob: false });
  // two trees for it to graze on
  {
    const gr = rng(5);
    const inst = new THREE.InstancedMesh(treeGeo, treeMat, 3);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    [[-1.2, -0.85], [-0.35, -1.4], [1.15, -0.55]].forEach(([x, z], i) => {
      s.setScalar(1.3 + gr() * 0.5);
      s.multiplyScalar(DINO_SCALE);
      inst.setMatrixAt(i, m.compose(new THREE.Vector3(DINO_AT[0] + x * DINO_SCALE, DINO_Y + 0.45 * DINO_SCALE, DINO_AT[1] + z * DINO_SCALE), q, s));
      inst.setColorAt(i, TREES[i % TREES.length]);
    });
    scene.add(inst);
  }

  const dino = new THREE.Group();
  dino.position.set(DINO_AT[0], DINO_Y + 0.53 * DINO_SCALE, DINO_AT[1]);
  dino.scale.setScalar(DINO_SCALE);
  dino.rotation.y = -0.45; // three-quarters on to the lighthouse view
  scene.add(dino);
  const dinoMat = new THREE.MeshStandardMaterial({ color: '#8fc29a', flatShading: true, roughness: 0.7, metalness: 0.05, emissive: '#1d3326', emissiveIntensity: 0.6 });
  const dinoDark = new THREE.MeshStandardMaterial({ color: '#5f9373', flatShading: true, roughness: 0.8 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#0b0d10' });
  {
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), dinoMat);
    body.scale.set(0.92, 0.56, 0.52);
    body.position.y = 0.98;
    dino.add(body);
    // a ridge of plates along the back
    const plateGeo = new THREE.ConeGeometry(0.09, 0.2, 4);
    for (let i = 0; i < 6; i++) {
      const pl = new THREE.Mesh(plateGeo, dinoDark);
      const a = -0.9 + i * 0.36;
      pl.position.set(a * 0.85, 0.98 + Math.cos(a * 1.1) * 0.56, 0);
      pl.rotation.z = -a * 0.6;
      dino.add(pl);
    }
    const legGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.78, 6);
    [[0.48, 0.27], [0.48, -0.27], [-0.46, 0.27], [-0.46, -0.27]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(legGeo, dinoMat);
      leg.position.set(x, 0.39, z);
      dino.add(leg);
    });
  }
  const tail = new THREE.Group();
  tail.position.set(-0.78, 0.98, 0);
  tail.add(new THREE.Mesh(taperTube([[0, 0, 0], [-0.6, -0.18, 0], [-1.2, -0.42, 0.12], [-1.65, -0.55, 0.4]], 0.3, 0.035), dinoMat));
  dino.add(tail);
  const neck = new THREE.Group();
  neck.position.set(0.62, 1.12, 0);
  neck.add(new THREE.Mesh(taperTube([[0, 0, 0], [0.34, 0.42, 0], [0.5, 1.0, 0], [0.56, 1.55, 0]], 0.27, 0.12), dinoMat));
  dino.add(neck);
  const head = new THREE.Group();
  head.position.set(0.56, 1.58, 0);
  neck.add(head);
  {
    const skull = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), dinoMat);
    skull.scale.set(0.3, 0.17, 0.17);
    skull.position.x = 0.14;
    head.add(skull);
    const eyeGeo = new THREE.SphereGeometry(0.032, 6, 4);
    [0.12, -0.12].forEach((z) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(0.2, 0.06, z * 1.05);
      head.add(eye);
    });
  }
  const dinoState = { roar: 0, base: dino.position.y };

  /* ----- fonts for the canvas textures ----- */

  await Promise.race([
    document.fonts ? document.fonts.load(`700 64px ${DISPLAY}`) : Promise.resolve(),
    new Promise((r) => setTimeout(r, 1500)),
  ]).catch(() => {});

  const texScale = low ? 0.6 : 1;
  const ready = []; // image loads to await before calling it done

  /* ----- stop 1: the apps, as phones ----- */

  const appsGroup = new THREE.Group();
  appsGroup.position.set(0, 3.7, -76);
  scene.add(appsGroup);

  const phoneBody = slabGeometry(0.82, 1.66, 0.13, 0.06, 0.02);
  const phoneScreen = screenGeometry(0.76, 1.6, 0.1);
  const phoneMat = new THREE.MeshStandardMaterial({ color: '#1a1d23', metalness: 0.7, roughness: 0.28 });
  const phones = [];

  function drawPhone(ctx, W, H, app, img) {
    const base = new THREE.Color('#0e1013');
    const acc = new THREE.Color(app.accent);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, base.clone().lerp(acc, 0.45).getStyle());
    g.addColorStop(0.65, '#0d0f14');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, H * 0.38, 0, W / 2, H * 0.38, W * 0.75);
    rg.addColorStop(0, acc.clone().multiplyScalar(1).getStyle().replace('rgb', 'rgba').replace(')', ',0.55)'));
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);

    const u = W / 420;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = `600 ${26 * u}px ${BODY}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('9:41', 40 * u, 46 * u);
    for (let i = 0; i < 3; i++) { ctx.fillRect(W - (70 - i * 14) * u, (40 - i * 3) * u, 9 * u, (12 + i * 3) * u); }

    const size = W * 0.42, ix = (W - size) / 2, iy = H * 0.38 - size / 2;
    ctx.save();
    roundRectPath(ctx, ix, iy, size, size, size * 0.22);
    ctx.clip();
    if (img) ctx.drawImage(img, ix, iy, size, size);
    else {
      ctx.fillStyle = app.accent; ctx.fillRect(ix, iy, size, size);
      ctx.fillStyle = '#0e1013'; ctx.font = `800 ${size * 0.55}px ${DISPLAY}`; ctx.textAlign = 'center';
      ctx.fillText(app.name[0], W / 2, H * 0.38 + size * 0.03);
    }
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f5efe4';
    ctx.font = `700 ${50 * u}px ${DISPLAY}`;
    ctx.fillText(app.name, W / 2, iy + size + 70 * u, W * 0.88);

    ctx.font = `600 ${24 * u}px ${BODY}`;
    const lw = ctx.measureText(app.label).width + 40 * u;
    ctx.fillStyle = app.label === 'Live' ? 'rgba(61,190,139,0.22)' : 'rgba(255,255,255,0.12)';
    roundRectPath(ctx, (W - lw) / 2, iy + size + 112 * u, lw, 44 * u, 22 * u); ctx.fill();
    ctx.fillStyle = app.label === 'Live' ? '#8ff0c4' : 'rgba(255,255,255,0.75)';
    ctx.fillText(app.label, W / 2, iy + size + 135 * u);

    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    roundRectPath(ctx, W * 0.32, H - 34 * u, W * 0.36, 8 * u, 4 * u); ctx.fill();
  }

  APPS.forEach((app, i) => {
    const W = Math.round(420 * texScale), H = Math.round(884 * texScale);
    const { ctx, tex } = canvasTexture(W, H);
    tex.anisotropy = maxAniso;
    drawPhone(ctx, W, H, app, null);
    tex.needsUpdate = true;
    ready.push(loadImage(`/apps/${app.id}/icon.png`).then((img) => {
      if (img) { drawPhone(ctx, W, H, app, img); tex.needsUpdate = true; }
    }));

    const phone = new THREE.Group();
    phone.add(new THREE.Mesh(phoneBody, phoneMat));
    const screen = new THREE.Mesh(phoneScreen, new THREE.MeshBasicMaterial({ map: tex, fog: true }));
    screen.position.z = 0.052;
    phone.add(screen);

    const R = 5.5, a = (i - (APPS.length - 1) / 2) * 0.0885;
    phone.position.set(Math.sin(a) * R, (i % 2 ? -0.62 : 0.62), R - Math.cos(a) * R + (i % 2 ? 0.12 : 0));
    phone.rotation.y = -a;
    phone.userData = { baseY: phone.position.y, baseRotY: -a, phase: i * 0.9 };
    appsGroup.add(phone);
    phones.push(phone);
  });

  /* ----- stop 2: the websites, as browser windows ----- */

  const sitesGroup = new THREE.Group();
  sitesGroup.position.set(0, 4.2, -104);
  sitesGroup.rotation.y = Math.atan2(1.4, 8.4);
  scene.add(sitesGroup);

  const frameBody = slabGeometry(2.4, 1.6, 0.09, 0.04, 0.015);
  const frameScreen = screenGeometry(2.32, 1.52, 0.06);
  const frames = [];

  function drawSite(ctx, W, H, site, img) {
    const u = W / 1160;
    ctx.fillStyle = '#12151b'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1c2128'; ctx.fillRect(0, 0, W, 58 * u);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc((30 + i * 26) * u, 29 * u, 8 * u, 0, 6.29); ctx.fill();
    });
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRectPath(ctx, 150 * u, 12 * u, W - 300 * u, 34 * u, 17 * u); ctx.fill();
    ctx.fillStyle = 'rgba(239,233,221,0.7)';
    ctx.font = `500 ${20 * u}px ${BODY}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(site.url, W / 2, 29 * u);
    const top = 58 * u, ah = H - top;
    if (img) {
      const s = W / img.width;
      ctx.drawImage(img, 0, 0, img.width, Math.min(img.height, ah / s), 0, top, W, Math.min(img.height * s, ah));
    } else {
      const g = ctx.createLinearGradient(0, top, W, H);
      g.addColorStop(0, '#2a2036'); g.addColorStop(1, '#0f1520');
      ctx.fillStyle = g; ctx.fillRect(0, top, W, ah);
      ctx.fillStyle = '#efe9dd'; ctx.font = `700 ${90 * u}px ${DISPLAY}`;
      ctx.fillText(site.name, W / 2, top + ah / 2);
    }
  }

  const FRAME_AT = [[-1.25, 0.95, 0.2, 0.16], [1.2, 0.15, -0.35, -0.14], [-0.55, -1.05, 0.55, 0.06]];
  SITES.forEach((site, i) => {
    const W = Math.round(1160 * texScale), H = Math.round(760 * texScale);
    const { ctx, tex } = canvasTexture(W, H);
    tex.anisotropy = maxAniso;
    drawSite(ctx, W, H, site, null);
    tex.needsUpdate = true;
    ready.push(loadImage(site.img).then((img) => {
      if (img) { drawSite(ctx, W, H, site, img); tex.needsUpdate = true; }
    }));
    const frame = new THREE.Group();
    frame.add(new THREE.Mesh(frameBody, phoneMat));
    const screen = new THREE.Mesh(frameScreen, new THREE.MeshBasicMaterial({ map: tex }));
    screen.position.z = 0.037;
    frame.add(screen);
    const [x, y, z, ry] = FRAME_AT[i];
    frame.position.set(x, y, z);
    frame.rotation.y = ry;
    frame.userData = { baseY: y, baseRotY: ry, phase: i * 1.7 };
    sitesGroup.add(frame);
    frames.push(frame);
  });

  /* ----- stops 8-13: the stack, a tower of layers ----- */

  const tower = new THREE.Group();
  tower.position.set(0, 0, -134);
  tower.rotation.y = Math.atan2(7.2, 8.6);
  scene.add(tower);
  addIsland(0, 0.15, -134, 4.2, 99, rng(99), { trees: false, bob: false });

  const slabGeo = slabGeometry(3.6, 2.4, 0.28, 0.45, 0.05);
  slabGeo.rotateX(-Math.PI / 2);
  slabGeo.translate(0, 0, 0);
  const edgeGeo = new THREE.EdgesGeometry(slabGeo, 25);
  const slabs = [];

  LAYERS.forEach(([kicker, title], i) => {
    const y = SLAB_Y(i);
    const group = new THREE.Group();
    group.position.y = y;
    const mat = new THREE.MeshStandardMaterial({ color: '#161b24', metalness: 0.55, roughness: 0.32, emissive: AMBER, emissiveIntensity: 0 });
    group.add(new THREE.Mesh(slabGeo, mat));
    const edgeMat = new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0.45 });
    group.add(new THREE.LineSegments(edgeGeo, edgeMat));

    const W = Math.round(1024 * texScale), H = Math.round(140 * texScale), u = W / 1024;
    const { ctx, tex } = canvasTexture(W, H);
    tex.anisotropy = maxAniso;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#e0a36a';
    ctx.font = `700 ${34 * u}px ${BODY}`;
    ctx.fillText(String(i + 1).padStart(2, '0'), 28 * u, H / 2);
    ctx.fillStyle = 'rgba(239,233,221,0.55)';
    ctx.font = `600 ${26 * u}px ${BODY}`;
    ctx.fillText(kicker.toUpperCase().split('').join(String.fromCharCode(8202)), 110 * u, H / 2);
    ctx.fillStyle = '#f5efe4';
    ctx.font = `700 ${58 * u}px ${DISPLAY}`;
    ctx.textAlign = 'right';
    ctx.fillText(title, W - 30 * u, H / 2);
    tex.needsUpdate = true;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
    label.position.set(0, 0, 1.26);
    group.add(label);

    tower.add(group);
    slabs.push({ group, mat, edgeMat, y, phase: i * 0.8 });
  });

  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uColor: { value: AMBER } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying float vY;
      void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; varying float vY;
      void main() {
        float flow = fract(vY * 0.38 + uTime * 0.55);
        float pulse = smoothstep(0.0, 0.08, flow) * smoothstep(0.35, 0.08, flow);
        float a = 0.18 + 0.9 * pulse;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
  });
  // The pole the layers hang on, one length per gap: it stops at each slab and at
  // the top of an open glass case, so it stays in view up close without ever
  // cutting through the little scenes inside.
  const poleGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 10);
  const glowGeo = new THREE.CylinderGeometry(0.06, 0.06, 1, 10, 1, true);
  const poleMat = new THREE.MeshStandardMaterial({ color: '#8d8178', metalness: 0.6, roughness: 0.35, emissive: AMBER, emissiveIntensity: 0.3 });
  const poles = Array.from({ length: LAYERS.length + 1 }, () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(poleGeo, poleMat), new THREE.Mesh(glowGeo, beamMat));
    tower.add(g);
    return g;
  });
  // caseTop(j): how far an open case reaches above slab j.
  function layPoles(caseTop) {
    poles.forEach((g, j) => {
      const from = j < slabs.length ? slabs[j].group.position.y + 0.28 + caseTop(j) : 0.3;
      const to = j === 0 ? slabs[0].group.position.y + 0.95 + caseTop(0) : slabs[j - 1].group.position.y;
      const len = to - from;
      g.visible = len > 0.02;
      if (!g.visible) return;
      g.position.y = from + len / 2;
      g.scale.y = len;
    });
  }
  layPoles(() => 0);
  let polesMoved = false;

  /* ----- stop 5: the lighthouse ----- */

  const lighthouse = new THREE.Group();
  lighthouse.position.set(-7, 0, -164);
  let lampMat, coneMat;
  scene.add(lighthouse);
  addIsland(-7, 0.2, -164, 3.2, 41, rng(41), { trees: true, bob: false });
  {
    const towerGeo = new THREE.CylinderGeometry(0.42, 0.68, 4.2, 12, 6);
    const p = towerGeo.attributes.position;
    const col = new Float32Array(p.count * 3);
    const cream = new THREE.Color('#efe6d6'), red = new THREE.Color('#b5523b');
    for (let i = 0; i < p.count; i++) {
      const band = Math.floor((p.getY(i) + 2.1) / 0.7);
      const c = band % 2 ? red : cream;
      col.set([c.r, c.g, c.b], i * 3);
    }
    towerGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const lhTower = new THREE.Mesh(towerGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.7 }));
    lhTower.position.y = 0.75 + 2.1;
    lighthouse.add(lhTower);
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.12, 14), new THREE.MeshStandardMaterial({ color: '#2a2a30', roughness: 0.6 }));
    gallery.position.y = 5.0;
    lighthouse.add(gallery);
    lampMat = new THREE.MeshBasicMaterial({ color: '#ffe2b0' });
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), lampMat);
    lamp.position.y = 5.3;
    lighthouse.add(lamp);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.55, 12), new THREE.MeshStandardMaterial({ color: '#23232a', roughness: 0.5 }));
    roof.position.y = 5.82;
    lighthouse.add(roof);
  }
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 5.3;
  lighthouse.add(beamPivot);
  {
    const coneGeo = new THREE.ConeGeometry(1.5, 16, 32, 1, true);
    coneGeo.translate(0, -8, 0);
    coneGeo.rotateZ(Math.PI / 2);
    coneMat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color('#ffd9a0') } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `
        varying float vAlong; varying vec3 vN; varying vec3 vV;
        void main() {
          vAlong = position.x / 16.0;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vN = normalize(normalMatrix * normal);
          vV = normalize(-mv.xyz);
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vAlong; varying vec3 vN; varying vec3 vV;
        void main() {
          float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6);
          float a = pow(1.0 - clamp(vAlong, 0.0, 1.0), 1.7) * edge * 0.5;
          gl_FragColor = vec4(uColor * a, a);
          #include <colorspace_fragment>
        }`,
    });
    const b1 = new THREE.Mesh(coneGeo, coneMat);
    const b2 = new THREE.Mesh(coneGeo, coneMat);
    b2.rotation.y = Math.PI;
    beamPivot.add(b1, b2);
  }
  if (!low) {
    const lamp = new THREE.PointLight('#ffcf8a', 40, 26, 2);
    lamp.position.set(-7, 5.4, -164);
    scene.add(lamp);
  }

  /* ----- fireflies everywhere ----- */

  const FF = low ? 200 : 520;
  const ffPos = new Float32Array(FF * 3), ffSeed = new Float32Array(FF);
  const fr = rng(3);
  for (let i = 0; i < FF; i++) {
    ffPos[i * 3] = (fr() - 0.5) * 34;
    ffPos[i * 3 + 1] = 0.6 + fr() * 11;
    ffPos[i * 3 + 2] = 12 - fr() * 195;
    ffSeed[i] = fr();
  }
  const ffGeo = new THREE.BufferGeometry();
  ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
  ffGeo.setAttribute('aSeed', new THREE.BufferAttribute(ffSeed, 1));
  const ffU = { uTime: U.uTime, uScale: { value: 1 }, uColor: { value: new THREE.Color('#ffc98a') } };
  const fireflies = new THREE.Points(ffGeo, new THREE.ShaderMaterial({
    uniforms: ffU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uScale; attribute float aSeed; varying float vA;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * 0.6 + aSeed * 6.28) * 0.35;
        p.x += cos(uTime * 0.4 + aSeed * 12.0) * 0.3;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = uScale * (8.0 + aSeed * 10.0) / -mv.z;
        vA = 0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 2.0 + aSeed * 30.0));
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor; varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = a * a * vA;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
  }));
  fireflies.frustumCulled = false;
  scene.add(fireflies);

  /* ----- a flock of birds circling the first islands ----- */

  const birdMat = new THREE.MeshBasicMaterial({ color: '#15121f', side: THREE.DoubleSide });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.11, 0, 0, 0.13, 0.56, 0, -0.06], 3));
  wingGeo.computeVertexNormals();
  const birdBody = new THREE.ConeGeometry(0.055, 0.34, 4);
  birdBody.rotateX(Math.PI / 2);
  const hitGeo = new THREE.SphereGeometry(0.75, 6, 4);
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  const birds = [];
  const flock = { scatter: 0 };
  {
    const br = rng(23);
    const N = low ? 9 : 15;
    for (let i = 0; i < N; i++) {
      const b = new THREE.Group();
      b.add(new THREE.Mesh(birdBody, birdMat));
      const wl = new THREE.Mesh(wingGeo, birdMat);
      const wr = new THREE.Mesh(wingGeo, birdMat);
      wr.scale.x = -1;
      b.add(wl, wr, new THREE.Mesh(hitGeo, hitMat));
      const sc = 0.9 + br() * 0.45;
      b.scale.setScalar(sc);
      b.userData = {
        wl, wr, off: new THREE.Vector3((br() - 0.5) * 7, (br() - 0.5) * 1.6, (br() - 0.5) * 5),
        phase: br() * 6.28, flap: 7 + br() * 3, wob: br() * 6.28,
      };
      scene.add(b);
      birds.push(b);
    }
  }
  const flockCenter = new THREE.Vector3(), flockDir = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);

  /* ----- a comet in the night sky, and shooting stars ----- */

  // One tail shader for both: bright at the head, fading and widening behind it.
  function tailMaterial(color) {
    return new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(color) }, uAlpha: { value: 0 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.y *= mix(0.18, 1.0, uv.x);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform float uAlpha; varying vec2 vUv;
        void main() {
          float along = pow(1.0 - vUv.x, 2.2);
          float across = 1.0 - abs(vUv.y - 0.5) * 2.0;
          float a = along * pow(across, 2.0) * uAlpha;
          vec3 c = mix(uColor, vec3(1.0), pow(1.0 - vUv.x, 8.0));
          gl_FragColor = vec4(c * a, a);
          #include <colorspace_fragment>
        }`,
    });
  }
  const tailGeo = new THREE.PlaneGeometry(1, 1);
  tailGeo.translate(0.5, 0, 0); // x = 0 at the head, 1 at the end

  const glowTex = (() => {
    const { c, ctx, tex } = canvasTexture(128, 128);
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.18, 'rgba(210,235,255,0.85)');
    g.addColorStop(0.45, 'rgba(140,190,255,0.25)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, c.width, c.height);
    tex.needsUpdate = true;
    return tex;
  })();

  // Lay a tail plane from `head` along `dir`, turned to face the camera.
  const _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3(), _m = new THREE.Matrix4();
  function aimTail(mesh, head, dir, len, width) {
    _x.copy(dir).normalize();
    _z.subVectors(camera.position, head).normalize();
    _y.crossVectors(_z, _x).normalize();
    _z.crossVectors(_x, _y);
    _m.makeBasis(_x, _y, _z);
    mesh.quaternion.setFromRotationMatrix(_m);
    mesh.position.copy(head);
    mesh.scale.set(len, width, 1);
  }

  const comet = new THREE.Group();
  const cometTail = new THREE.Mesh(tailGeo, tailMaterial('#8fd0ff'));
  const cometTail2 = new THREE.Mesh(tailGeo, tailMaterial('#ffd7a8'));
  const cometHead = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  cometHead.scale.setScalar(9);
  const cometHit = new THREE.Mesh(new THREE.SphereGeometry(12, 8, 6), hitMat);
  comet.add(cometTail, cometTail2, cometHead, cometHit);
  cometTail.frustumCulled = cometTail2.frustumCulled = cometHead.frustumCulled = false;
  scene.add(comet);
  // Low over the horizon ahead of the night stops (stack and lighthouse), its tail up and to the right.
  const cometState = { pos: new THREE.Vector3(-225, 38, -396), dir: new THREE.Vector3(0.64, 0.55, -0.48).normalize(), flare: 0 };
  const dustDir = new THREE.Vector3(0.74, 0.32, -0.56).normalize();

  const stars = [];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(tailGeo, tailMaterial(i % 2 ? '#bfe2ff' : '#ffe1b8'));
    m.frustumCulled = false;
    m.visible = false;
    scene.add(m);
    stars.push({ m, pos: new THREE.Vector3(), vel: new THREE.Vector3(), t: 1, life: 1, len: 8 });
  }
  function shoot(from, vel, { life = 1.1, len = 9 } = {}) {
    const s = stars.find((x) => x.t >= x.life) || stars[0];
    s.pos.copy(from); s.vel.copy(vel); s.t = 0; s.life = life; s.len = len;
    s.m.visible = true;
  }
  let nextShoot = 4;
  const camFwd = new THREE.Vector3(), camRight = new THREE.Vector3(), camUp = new THREE.Vector3();
  // Start somewhere in the upper sky the reader can see (right of the text panel).
  function shootAhead(r) {
    camera.getWorldDirection(camFwd);
    camRight.crossVectors(camFwd, up).normalize();
    camUp.crossVectors(camRight, camFwd).normalize();
    const from = camera.position.clone().addScaledVector(camFwd, 140)
      .addScaledVector(camRight, (r() - 0.45) * 90).addScaledVector(camUp, 18 + r() * 28);
    const vel = camRight.clone().multiplyScalar(r() < 0.5 ? -1 : 1).multiplyScalar(70 + r() * 40).addScaledVector(up, -35 - r() * 20);
    shoot(from, vel);
  }
  const sr = rng(77);

  /* ----- stops 1-5: from idea to launch, one island each ----- */

  const story = []; // per island: { group, baseY, phase }
  const TOP = 0.5;  // the island's surface, in its own coordinates
  function storyIsland(i) {
    const [x, y, z] = STORY_AT[i];
    const g = addIsland(x, y, z, 2.0, 200 + i * 7, rng(200 + i), { trees: false, bob: false });
    story.push({ group: g, baseY: y, phase: i * 1.3 });
    return g;
  }
  const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.75, ...extra });
  const faceCam = Math.atan2(2.3, 7.2); // turn things towards the camera's side
  const storyToy = [0, 0, 0, 0, 0];     // click reactions, each fading from 1 to 0

  // 1 · Concept: a person with a light bulb
  const ideaIsland = storyIsland(0);
  const person = new THREE.Group();
  person.position.set(-0.25, TOP, 0.15);
  person.rotation.y = faceCam;
  ideaIsland.add(person);
  {
    const skin = flat('#7a4b33'), shirt = flat('#e0a36a'), dark = flat('#2b3140');
    const legGeo = new THREE.CylinderGeometry(0.075, 0.068, 0.56, 7);
    [-0.09, 0.09].forEach((x) => { const l = new THREE.Mesh(legGeo, dark); l.position.set(x, 0.28, 0); person.add(l); });
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.3, 3, 8), shirt);
    torso.position.y = 0.88; person.add(torso);
    const headM = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin);
    headM.position.y = 1.31; person.add(headM);
    const armGeo = new THREE.CapsuleGeometry(0.048, 0.34, 3, 6);
    armGeo.translate(0, -0.21, 0); // pivot at the shoulder
    const armL = new THREE.Mesh(armGeo, shirt); armL.position.set(-0.21, 1.06, 0); armL.rotation.z = -0.12; person.add(armL);
    const armR = new THREE.Mesh(armGeo, shirt); armR.position.set(0.21, 1.06, 0); armR.rotation.z = 2.8; person.add(armR); // "eureka!"
  }
  const bulb = new THREE.Group();
  bulb.position.set(0.05, TOP + 2.05, 0.15);
  ideaIsland.add(bulb);
  const bulbMat = new THREE.MeshStandardMaterial({ color: '#fff4cf', emissive: '#ffcf6a', emissiveIntensity: 0, roughness: 0.2, transparent: true, opacity: 0.92 });
  bulb.add(new THREE.Mesh(new THREE.SphereGeometry(0.23, 16, 12), bulbMat));
  {
    const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.16, 10), flat('#9aa0aa', { metalness: 0.6, roughness: 0.4 }));
    neckM.position.y = -0.26; bulb.add(neckM);
  }
  const bulbHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffcf6a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
  bulbHalo.scale.setScalar(2.2);
  bulb.add(bulbHalo);
  const rays = new THREE.Group();
  {
    const rayGeo = new THREE.BoxGeometry(0.03, 0.16, 0.03);
    rayGeo.translate(0, 0.42, 0);
    const rayMat = new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0 });
    for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(rayGeo, rayMat); r.rotation.z = (i / 8) * Math.PI * 2; rays.add(r); }
    rays.userData.mat = rayMat;
  }
  bulb.add(rays);

  // 2 · Design: a sketch drawing itself on an easel
  const designIsland = storyIsland(1);
  const board = new THREE.Group();
  board.position.set(0, TOP + 1.15, 0);
  board.rotation.set(-0.06, faceCam, 0);
  designIsland.add(board);
  const SKW = Math.round(640 * texScale), SKH = Math.round(440 * texScale);
  const sketch = canvasTexture(SKW, SKH);
  sketch.tex.anisotropy = maxAniso;
  {
    board.add(new THREE.Mesh(slabGeometry(2.1, 1.45, 0.06, 0.05, 0.012), phoneMat));
    const paper = new THREE.Mesh(screenGeometry(2.0, 1.35, 0.04), new THREE.MeshBasicMaterial({ map: sketch.tex }));
    paper.position.z = 0.04;
    board.add(paper);
    const wood = flat('#8a5a3a');
    const legGeo = new THREE.CylinderGeometry(0.03, 0.03, 1.7, 5);
    [[-0.62, 0.1], [0.62, 0.1]].forEach(([x, rz]) => {
      const l = new THREE.Mesh(legGeo, wood); l.position.set(x, -0.55, -0.08); l.rotation.set(0.1, 0, x > 0 ? -rz : rz); board.add(l);
    });
    const back = new THREE.Mesh(legGeo, wood); back.position.set(0, -0.5, -0.45); back.rotation.x = -0.4; board.add(back);
  }
  const pencil = new THREE.Group();
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6), flat('#f2b544'));
    body.position.y = 0.26;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 6), flat('#3a2a20'));
    tip.rotation.x = Math.PI; tip.position.y = 0.02;
    pencil.add(body, tip);
    pencil.rotation.set(0.5, 0, -0.5);
  }
  board.add(pencil);
  // The sketch: two wireframe screens and an arrow, as polylines in canvas pixels (640 x 440).
  const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]];
  const SKETCH = [
    box(70, 40, 170, 360), [[90, 88], [220, 88]], box(95, 108, 120, 90), [[95, 222], [215, 222]], [[95, 244], [190, 244]], [[95, 266], [205, 266]], box(110, 318, 90, 34),
    [[268, 220], [360, 220]], [[344, 204], [362, 220], [344, 236]],
    box(390, 40, 170, 360), box(410, 78, 60, 60), box(480, 78, 60, 60), box(410, 148, 60, 60), box(480, 148, 60, 60), [[410, 238], [540, 238]], [[410, 260], [510, 260]], box(420, 318, 110, 34),
  ];
  const sketchLen = SKETCH.reduce((a, pl) => a + pl.slice(1).reduce((b, q, k) => b + Math.hypot(q[0] - pl[k][0], q[1] - pl[k][1]), 0), 0);
  let sketchDrawn = -1;
  const sketchTip = [70, 40];
  function drawSketch(k) {
    const { ctx } = sketch, sx = SKW / 640, sy = SKH / 440;
    ctx.fillStyle = '#f4ecdc'; ctx.fillRect(0, 0, SKW, SKH);
    ctx.strokeStyle = 'rgba(80,110,160,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < 640; x += 32) { ctx.beginPath(); ctx.moveTo(x * sx, 0); ctx.lineTo(x * sx, SKH); ctx.stroke(); }
    for (let y = 0; y < 440; y += 32) { ctx.beginPath(); ctx.moveTo(0, y * sy); ctx.lineTo(SKW, y * sy); ctx.stroke(); }
    let left = k * sketchLen;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.lineWidth = 4.5 * sx;
    for (const pl of SKETCH) {
      if (left <= 0) break;
      ctx.strokeStyle = pl.length === 3 && pl[0][0] === 344 || pl[0][0] === 268 ? '#d9822b' : '#2b2f3a';
      ctx.beginPath(); ctx.moveTo(pl[0][0] * sx, pl[0][1] * sy);
      for (let q = 1; q < pl.length && left > 0; q++) {
        const [ax, ay] = pl[q - 1], [bx, by] = pl[q];
        const seg = Math.hypot(bx - ax, by - ay), f = Math.min(1, left / seg);
        const ex = ax + (bx - ax) * f, ey = ay + (by - ay) * f;
        ctx.lineTo(ex * sx, ey * sy);
        sketchTip[0] = ex; sketchTip[1] = ey;
        left -= seg;
      }
      ctx.stroke();
    }
    sketch.tex.needsUpdate = true;
  }
  drawSketch(0);

  // 3 · Build: blocks flying together into a phone
  const buildIsland = storyIsland(2);
  const build = new THREE.Group();
  build.position.set(0, TOP + 1.12, 0);
  build.rotation.y = faceCam;
  buildIsland.add(build);
  const BCOLS = 3, BROWS = 6, BS = 0.27;
  const blocks = new THREE.InstancedMesh(new THREE.BoxGeometry(BS * 0.94, BS * 0.94, 0.16), flat('#ffffff', { roughness: 0.5 }), BCOLS * BROWS);
  const blockData = [];
  {
    const br = rng(61), pal = ['#7d9bff', '#e0a36a', '#3dbe8b', '#b48cff', '#ffd23f'].map((c) => new THREE.Color(c));
    for (let r = 0; r < BROWS; r++) for (let c = 0; c < BCOLS; c++) {
      const j = r * BCOLS + c;
      const a = br() * Math.PI * 2, d = 0.7 + br() * 1.1;
      blockData.push({
        to: new THREE.Vector3((c - 1) * BS, (r - 2.5) * BS, 0),
        from: new THREE.Vector3(Math.cos(a) * d, -1.0 + br() * 0.25, Math.sin(a) * d * 0.7),
        rot: new THREE.Quaternion().setFromEuler(new THREE.Euler(br() * 3, br() * 3, br() * 3)),
        delay: (BROWS - 1 - r) / BROWS * 0.5 + br() * 0.15,
      });
      blocks.setColorAt(j, pal[j % pal.length]);
    }
  }
  build.add(blocks);
  const buildScreen = canvasTexture(Math.round(420 * texScale), Math.round(884 * texScale));
  drawPhone(buildScreen.ctx, buildScreen.c.width, buildScreen.c.height, { name: 'Your app', accent: '#e0a36a', label: 'Built' }, null);
  buildScreen.tex.needsUpdate = true;
  const buildScreenMat = new THREE.MeshBasicMaterial({ map: buildScreen.tex, transparent: true, opacity: 0 });
  {
    const scr = new THREE.Mesh(screenGeometry(BS * 3, BS * 6, 0.08), buildScreenMat);
    scr.position.z = 0.085;
    build.add(scr);
  }
  const _bm = new THREE.Matrix4(), _bq = new THREE.Quaternion(), _bp = new THREE.Vector3(), _bs = new THREE.Vector3(1, 1, 1), _qi = new THREE.Quaternion();
  let buildShown = -1;
  function placeBlocks(a) {
    blockData.forEach((b, j) => {
      let k = THREE.MathUtils.clamp(a * 1.6 - b.delay, 0, 1);
      k = 1 - Math.pow(1 - k, 3);
      _bp.lerpVectors(b.from, b.to, k);
      _bp.y += Math.sin(Math.PI * k) * 0.5;
      _bq.slerpQuaternions(b.rot, _qi, k);
      blocks.setMatrixAt(j, _bm.compose(_bp, _bq, _bs));
    });
    blocks.instanceMatrix.needsUpdate = true;
    buildScreenMat.opacity = THREE.MathUtils.smoothstep(a, 0.88, 1);
  }
  placeBlocks(0);

  // 4 · Launch: a rocket on its pad
  const launchIsland = storyIsland(3);
  const RED = flat('#b5523b'), CREAM = flat('#efe6d6');
  {
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 0.12, 10), flat('#2a2c33'));
    pad.position.y = TOP + 0.06;
    launchIsland.add(pad);
  }
  const rocket = new THREE.Group();
  rocket.position.y = TOP + 0.12;
  launchIsland.add(rocket);
  {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 1.05, 12), CREAM); body.position.y = 0.62;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.45, 12), RED); nose.position.y = 1.37;
    const win = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.03, 14), new THREE.MeshStandardMaterial({ color: '#2a4a7a', emissive: '#3b6fd1', emissiveIntensity: 0.5, roughness: 0.2 }));
    win.rotation.x = Math.PI / 2; win.position.set(0, 0.85, 0.2);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.12, 10), flat('#2a2c33')); nozzle.position.y = 0.04;
    rocket.add(body, nose, win, nozzle);
    const finGeo = new THREE.BoxGeometry(0.04, 0.34, 0.26);
    for (let i = 0; i < 3; i++) {
      const fin = new THREE.Mesh(finGeo, RED);
      const a = i * (Math.PI * 2 / 3) + 0.4;
      fin.position.set(Math.sin(a) * 0.24, 0.2, Math.cos(a) * 0.24);
      fin.rotation.y = a;
      rocket.add(fin);
    }
    rocket.rotation.y = faceCam;
  }
  const flameGeo = new THREE.ConeGeometry(0.14, 0.7, 10, 1, true);
  flameGeo.rotateX(Math.PI); flameGeo.translate(0, -0.33, 0);
  const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: '#ff9a4a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  const flameIn = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
  flameIn.scale.set(0.55, 0.6, 0.55);
  rocket.add(flame, flameIn);
  const puffs = [];
  {
    const puffMat = new THREE.SpriteMaterial({ map: glowTex, color: '#cfc6d6', transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 10; i++) {
      const s = new THREE.Sprite(puffMat.clone());
      s.position.y = TOP + 0.15;
      launchIsland.add(s);
      puffs.push({ s, a: (i / 10) * Math.PI * 2, k: i / 10 });
    }
  }

  // 5 · Improve: a phone with growing bars, turning gears, a rising arrow
  const improveIsland = storyIsland(4);
  const chart = canvasTexture(Math.round(420 * texScale), Math.round(884 * texScale));
  let chartShown = -1;
  function drawChart(k) {
    const { ctx, c } = chart, W = c.width, H = c.height, u = W / 420;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#1d2433'); g.addColorStop(1, '#0d0f14');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#f5efe4'; ctx.font = `700 ${44 * u}px ${DISPLAY}`; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    ctx.fillText('Updates', 36 * u, 120 * u);
    const vs = ['v1.0', 'v1.1', 'v1.2', 'v1.3', 'v1.4'];
    const base = H - 150 * u, bw = 52 * u, gap = 18 * u;
    vs.forEach((v, i) => {
      const grow = THREE.MathUtils.clamp(k * 1.5 - i * 0.12, 0, 1);
      const h = (110 + i * 95) * u * (1 - Math.pow(1 - grow, 3));
      const x = 36 * u + i * (bw + gap);
      ctx.fillStyle = i === vs.length - 1 ? '#e0a36a' : 'rgba(224,163,106,0.45)';
      roundRectPath(ctx, x, base - h, bw, Math.max(h, 2), 10 * u); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.font = `600 ${20 * u}px ${BODY}`; ctx.textAlign = 'center';
      ctx.fillText(v, x + bw / 2, base + 36 * u);
      ctx.textAlign = 'left';
    });
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    roundRectPath(ctx, W * 0.32, H - 34 * u, W * 0.36, 8 * u, 4 * u); ctx.fill();
    chart.tex.needsUpdate = true;
  }
  drawChart(0);
  const improvePhone = new THREE.Group();
  improvePhone.position.set(-0.35, TOP + 1.0, 0.1);
  improvePhone.rotation.y = faceCam;
  improveIsland.add(improvePhone);
  {
    improvePhone.add(new THREE.Mesh(phoneBody, phoneMat));
    const scr = new THREE.Mesh(phoneScreen, new THREE.MeshBasicMaterial({ map: chart.tex }));
    scr.position.z = 0.052;
    improvePhone.add(scr);
  }
  function gear(r, teeth, color) {
    const g = new THREE.Group();
    const m = flat(color, { metalness: 0.5, roughness: 0.45 });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.12, 18), m);
    disc.rotation.x = Math.PI / 2;
    g.add(disc);
    const toothGeo = new THREE.BoxGeometry(0.11, 0.13, 0.12);
    for (let i = 0; i < teeth; i++) {
      const a = (i / teeth) * Math.PI * 2, t = new THREE.Mesh(toothGeo, m);
      t.position.set(Math.cos(a) * (r + 0.05), Math.sin(a) * (r + 0.05), 0); t.rotation.z = a; g.add(t);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.3, r * 0.3, 0.14, 10), flat('#2a2c33'));
    hub.rotation.x = Math.PI / 2; g.add(hub);
    return g;
  }
  const gearA = gear(0.36, 10, '#e0a36a'), gearB = gear(0.22, 7, '#9aa0aa');
  gearA.position.set(0.75, TOP + 0.62, -0.25);
  gearB.position.set(0.75 + 0.36 + 0.22 + 0.06, TOP + 0.95, -0.25);
  gearA.rotation.y = gearB.rotation.y = faceCam;
  improveIsland.add(gearA, gearB);
  const arrow = new THREE.Group();
  {
    const amber = new THREE.MeshStandardMaterial({ color: '#e0a36a', emissive: '#e0a36a', emissiveIntensity: 0.35, flatShading: true });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 8), amber); shaft.position.y = 0.3;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 8), amber); head.position.y = 0.72;
    arrow.add(shaft, head);
    arrow.position.set(0.45, TOP + 1.35, 0.35);
    arrow.rotation.z = -0.35;
  }
  improveIsland.add(arrow);

  // The idea's spark travels the whole way, island to island.
  const sparkCurve = (() => {
    scene.updateMatrixWorld(true);
    const w = (o, y = 0) => o.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, y, 0));
    return new THREE.CatmullRomCurve3([w(bulb), w(board, 0.3), w(build), w(rocket, 1.4), w(improvePhone, 0.4)], false, 'centripetal');
  })();
  const sparkMat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, uColor: { value: new THREE.Color('#ffcf8a') }, uReach: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime, uReach; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float dash = smoothstep(0.35, 0.5, fract(vUv.x * 60.0 - uTime * 1.2));
        float lit = step(vUv.x, uReach);
        float a = (0.08 + 0.55 * lit) * dash;
        gl_FragColor = vec4(uColor * a, a);
        #include <colorspace_fragment>
      }`,
  });
  const sparkTube = new THREE.Mesh(new THREE.TubeGeometry(sparkCurve, 220, 0.022, 5, false), sparkMat);
  scene.add(sparkTube);
  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: '#ffd59a', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  spark.scale.setScalar(0.9);
  scene.add(spark);

  /* ----- the cottage, at the sunrise (opens the photo gallery) ----- */

  const cottageIsland = addIsland(COTTAGE_AT[0], COTTAGE_Y, COTTAGE_AT[1], 2.3, 33, rng(33), { trees: false, bob: false });
  cottageIsland.scale.setScalar(COTTAGE_SCALE);
  const cottage = new THREE.Group();
  cottage.position.set(0, 0.62, 0);
  cottage.rotation.y = 0.9; // three-quarters on to the journey's last view
  cottageIsland.add(cottage);
  const windowMat = new THREE.MeshBasicMaterial({ color: '#ffd27a' });
  {
    const walls = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.85, 1.0), flat('#efe2cc'));
    walls.position.y = 0.425;
    const tri = new THREE.Shape();
    tri.moveTo(-0.8, 0); tri.lineTo(0.8, 0); tri.lineTo(0, 0.62); tri.lineTo(-0.8, 0);
    const roofGeo = new THREE.ExtrudeGeometry(tri, { depth: 1.18, bevelEnabled: false });
    roofGeo.translate(0, 0, -0.59);
    const roof = new THREE.Mesh(roofGeo, flat('#b5523b'));
    roof.position.y = 0.85;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.46, 0.03), flat('#5a3a28'));
    door.position.set(0, 0.23, 0.51);
    const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.18), flat('#8a5a3a'));
    chimney.position.set(0.38, 1.2, -0.2);
    cottage.add(walls, roof, door, chimney);
    const winGeo = new THREE.PlaneGeometry(0.24, 0.22);
    [[-0.38, 0.5, 0.505, 0], [0.38, 0.5, 0.505, 0], [0.655, 0.5, 0, Math.PI / 2]].forEach(([x, y, z, ry]) => {
      const w = new THREE.Mesh(winGeo, windowMat); w.position.set(x, y, z); w.rotation.y = ry; cottage.add(w);
    });
    const stoneGeo = new THREE.CylinderGeometry(0.1, 0.11, 0.04, 6);
    for (let i = 0; i < 4; i++) {
      const st = new THREE.Mesh(stoneGeo, flat('#8f8a86'));
      st.position.set(Math.sin(i) * 0.06, 0.0, 0.7 + i * 0.22); cottage.add(st);
    }
    const ti = new THREE.InstancedMesh(treeGeo, treeMat, 2);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion();
    [[-1.25, -0.3, 1.5], [1.2, -0.6, 1.2]].forEach(([x, z, sc], i) => {
      ti.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.45, z), q, new THREE.Vector3(sc, sc, sc)));
      ti.setColorAt(i, TREES[i + 1]);
    });
    cottageIsland.add(ti);
  }
  const smoke = [];
  {
    const smokeMat = new THREE.SpriteMaterial({ map: glowTex, color: '#d9d2dc', transparent: true, opacity: 0, depthWrite: false });
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(smokeMat.clone());
      cottage.add(s);
      smoke.push({ s, k: i / 5 });
    }
  }
  if (!low) {
    const glow = new THREE.PointLight('#ffc070', 6, 6, 2);
    glow.position.set(0, 0.6, 1.0);
    cottage.add(glow);
  }

  /* ----- the stack's glass cases: a small scene inside each layer ----- */

  // When the camera reaches a layer's stop, the layers above lift away, the
  // ones below sink, and a glass case grows on top of it with a little scene
  // inside. Glowing dots fall from the open case to the layer underneath:
  // a tap on a screen ends up, layer by layer, as a safe payment.
  const SLAB_TOP = 0.28, CASE_W = 3.3, CASE_H = 1.2, CASE_D = 2.1;
  const caseGeo = new THREE.BoxGeometry(CASE_W, CASE_H, CASE_D);
  caseGeo.translate(0, CASE_H / 2, 0);
  const caseEdgeGeo = new THREE.EdgesGeometry(caseGeo);
  const dotGeo = new THREE.SphereGeometry(1, 10, 8);
  const goodMat = new THREE.MeshBasicMaterial({ color: '#ffcf8a' });
  const badMat = new THREE.MeshBasicMaterial({ color: '#ff5a4a' });
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const ss = THREE.MathUtils.smoothstep;
  const ICON_COLS = ['#e0a36a', '#6fb3ff', '#7ee0a8', '#ff8a7a', '#c9a2ff', '#ffd36b', '#5fd4d4', '#f2f2f2'];
  function paintTex(w, h, draw) {
    const { ctx, tex } = canvasTexture(w, h);
    draw(ctx, w, h);
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  }
  const dot = (mat = goodMat) => new THREE.Mesh(dotGeo, mat);

  const cases = slabs.map((s) => {
    const root = new THREE.Group();
    root.position.y = SLAB_TOP;
    root.visible = false;
    s.group.add(root);
    const glassMat = new THREE.MeshStandardMaterial({ color: '#d6e4ff', transparent: true, opacity: 0, roughness: 0.06, metalness: 0.25, depthWrite: false, side: THREE.DoubleSide });
    const rimMat = new THREE.LineBasicMaterial({ color: AMBER, transparent: true, opacity: 0 });
    const shell = new THREE.Group();
    shell.add(new THREE.Mesh(caseGeo, glassMat), new THREE.LineSegments(caseEdgeGeo, rimMat));
    const inner = new THREE.Group();
    shell.scale.set(1, 1e-3, 1);
    inner.scale.setScalar(1e-3);
    root.add(shell, inner);
    return { root, shell, inner, glassMat, rimMat, open: 0, update: () => {} };
  });

  // 01 · Screens: a phone and a browser window, a tap rippling on the phone.
  {
    const c = cases[0], g = c.inner;
    const phoneTex = paintTex(220, 440, (x, w, h) => {
      const gr = x.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#2c1f3d'); gr.addColorStop(1, '#0e1420');
      x.fillStyle = gr; x.fillRect(0, 0, w, h);
      x.fillStyle = 'rgba(255,255,255,.8)'; x.font = `600 18px ${BODY}`; x.fillText('9:41', 18, 30);
      for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) {
        x.fillStyle = ICON_COLS[(r * 4 + k * 3) % ICON_COLS.length];
        roundRectPath(x, 18 + k * 50, 62 + r * 64, 36, 36, 9); x.fill();
      }
      x.fillStyle = 'rgba(255,255,255,.55)'; roundRectPath(x, 70, h - 22, 80, 6, 3); x.fill();
    });
    const webTex = paintTex(480, 300, (x, w, h) => {
      x.fillStyle = '#f3ede4'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#1c1a22'; x.fillRect(0, 0, w, 34);
      ['#ff6b5e', '#ffbd2e', '#28c840'].forEach((cl, k) => { x.fillStyle = cl; x.beginPath(); x.arc(20 + k * 18, 17, 6, 0, 7); x.fill(); });
      x.fillStyle = 'rgba(255,255,255,.16)'; roundRectPath(x, 90, 9, 300, 16, 8); x.fill();
      x.fillStyle = '#e0a36a'; roundRectPath(x, 24, 56, 250, 22, 6); x.fill();
      x.fillStyle = '#2b2733'; roundRectPath(x, 24, 90, 190, 12, 6); x.fill(); roundRectPath(x, 24, 110, 150, 12, 6); x.fill();
      x.fillStyle = '#1c1a22'; roundRectPath(x, 24, 136, 96, 28, 14); x.fill();
      x.fillStyle = '#d9cbb7'; roundRectPath(x, 300, 52, 156, 112, 12); x.fill();
      for (let k = 0; k < 3; k++) { x.fillStyle = ICON_COLS[k + 1]; roundRectPath(x, 24 + k * 148, 188, 136, 90, 12); x.fill(); }
    });
    const body = flat('#14161c', { metalness: 0.4, roughness: 0.4 });
    const phone = new THREE.Group();
    phone.add(new THREE.Mesh(slabGeometry(0.52, 1.02, 0.09, 0.05, 0.012), body));
    const pScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.92), new THREE.MeshBasicMaterial({ map: phoneTex }));
    pScreen.position.z = 0.04;
    phone.add(pScreen);
    const ringMat = new THREE.MeshBasicMaterial({ color: '#ffe0b0', transparent: true, opacity: 0, depthWrite: false });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 24), ringMat);
    ring.position.set(0.04, 0.12, 0.045);
    phone.add(ring);
    phone.position.set(-0.85, 0.64, 0.2);
    phone.rotation.set(-0.06, 0.3, 0);
    const web = new THREE.Group();
    web.add(new THREE.Mesh(slabGeometry(1.62, 1.05, 0.06, 0.04, 0.01), body));
    const wScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.56, 0.99), new THREE.MeshBasicMaterial({ map: webTex }));
    wScreen.position.z = 0.035;
    web.add(wScreen);
    web.position.set(0.5, 0.67, -0.2);
    web.rotation.y = -0.18;
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.15, 8), body);
    neck.position.set(0.5, 0.075, -0.24);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.26), body);
    foot.position.set(0.5, 0.015, -0.24);
    g.add(phone, web, neck, foot);
    c.update = (t) => {
      phone.position.y = 0.64 + Math.sin(t * 1.3) * 0.04;
      const u = (t / 1.8) % 1;
      ring.scale.setScalar(1 + u * 2.6);
      ringMat.opacity = (1 - u) * 0.9;
    };
  }

  // 02 · Edge: a gate in a wall. Good requests pass through and drop below;
  // bad ones bounce off with a red flash.
  {
    // Built with the requests running along x, then turned so they come
    // from the back of the case, through the gate, towards the reader.
    const c = cases[1], g = new THREE.Group();
    g.rotation.y = -Math.PI / 2;
    g.scale.set(0.72, 1, 1);
    c.inner.add(g);
    const stone = flat('#454c59', { roughness: 0.85 });
    const wallGeo = new THREE.BoxGeometry(0.2, 0.5, 0.72), merlonGeo = new THREE.BoxGeometry(0.2, 0.1, 0.12);
    [-0.6, 0.6].forEach((z) => {
      const w = new THREE.Mesh(wallGeo, stone); w.position.set(0.15, 0.25, z); g.add(w);
      for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(merlonGeo, stone); m.position.set(0.15, 0.55, z - 0.27 + k * 0.27); g.add(m); }
    });
    const roof = flat('#8a3b2e');
    [-0.3, 0.3].forEach((z) => {
      const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.78, 10), stone); tw.position.set(0.15, 0.39, z); g.add(tw);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.26, 10), roof); cone.position.set(0.15, 0.91, z); g.add(cone);
    });
    const archMat = new THREE.MeshBasicMaterial({ color: '#e0a36a' });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.03, 8, 20, Math.PI), archMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.set(0.15, 0.5, 0);
    g.add(arch);
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.2, 24), new THREE.MeshBasicMaterial({ color: '#05060a' }));
    hole.rotation.x = -Math.PI / 2; hole.position.set(1.15, 0.006, 0);
    const holeRim = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.24, 24), new THREE.MeshBasicMaterial({ color: '#e0a36a' }));
    holeRim.rotation.x = -Math.PI / 2; holeRim.position.set(1.15, 0.008, 0);
    g.add(hole, holeRim);
    const N = 7, dots = Array.from({ length: N }, () => { const d = dot(); g.add(d); return d; });
    const red = new THREE.Color('#ff5a4a'), amber = new THREE.Color('#e0a36a');
    c.update = (t) => {
      let flash = 0;
      dots.forEach((d, k) => {
        const run = t * 0.32 + k / N, u = run % 1, cyc = Math.floor(run);
        const bad = hash(k * 13 + cyc) < 0.28;
        const z0 = (hash(k * 7 + cyc * 3) - 0.5) * 1.5;
        d.material = bad ? badMat : goodMat;
        let x, y = 0.1, z, sc = 0.055;
        if (!bad) {
          if (u < 0.55) { const a = u / 0.55; x = -1.5 + a * 1.65; z = z0 * (1 - a); y += Math.abs(Math.sin(a * 9)) * 0.05; }
          else if (u < 0.8) { const a = (u - 0.55) / 0.25; x = 0.15 + a; z = 0; }
          else { const a = (u - 0.8) / 0.2; x = 1.15; z = 0; y = 0.1 - a * 0.25; sc *= 1 - a; }
        } else if (u < 0.5) { const a = u / 0.5; x = -1.5 + a * 1.5; z = z0 * (1 - a); y += Math.abs(Math.sin(a * 9)) * 0.05; }
        else if (u < 0.8) { const a = (u - 0.5) / 0.3; x = -a * 0.8; z = 0; y = 0.1 + Math.sin(a * Math.PI) * 0.4; sc *= 1 - a; flash = Math.max(flash, 1 - a * 3); }
        else { x = -1.5; z = 0; sc = 0; }
        d.position.set(x, y, z);
        d.scale.setScalar(Math.max(sc, 1e-3));
      });
      archMat.color.copy(amber).lerp(red, Math.max(0, flash));
    };
  }

  // 03 · Data: tables with padlocks. Dots land on them; one without the
  // right key gets turned away by the lock.
  {
    const c = cases[2], g = c.inner;
    const tableTex = paintTex(256, 140, (x, w, h) => {
      x.fillStyle = '#121822'; x.fillRect(0, 0, w, h);
      x.fillStyle = '#e0a36a'; x.fillRect(0, 0, w, 26);
      x.fillStyle = 'rgba(239,233,221,.38)';
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { roundRectPath(x, 12 + k * 82, 38 + r * 25, 64, 10, 5); x.fill(); }
    });
    const front = new THREE.MeshBasicMaterial({ map: tableTex });
    const boxGeo = new THREE.BoxGeometry(0.62, 0.36, 0.44);
    const bodyGeo = new THREE.BoxGeometry(0.12, 0.1, 0.05), shackleGeo = new THREE.TorusGeometry(0.04, 0.012, 6, 12, Math.PI);
    const spots = [[-1.0, 0.45], [0, 0.45], [1.0, 0.45], [-0.5, -0.4], [0.5, -0.4]];
    const tables = spots.map(([x, z]) => {
      const side = new THREE.MeshStandardMaterial({ color: '#1b2230', metalness: 0.4, roughness: 0.4, emissive: AMBER, emissiveIntensity: 0 });
      const box = new THREE.Mesh(boxGeo, [side, side, side, side, front, side]);
      box.position.set(x, 0.18 + (z < 0 ? 0.12 : 0), z);
      const lockMat = flat('#d9a441', { metalness: 0.7, roughness: 0.35, emissive: '#ff3b2e', emissiveIntensity: 0 });
      const lock = new THREE.Group();
      lock.add(new THREE.Mesh(bodyGeo, lockMat));
      const sh = new THREE.Mesh(shackleGeo, lockMat); sh.position.y = 0.05; lock.add(sh);
      lock.position.set(0.22, -0.09, 0.245);
      box.add(lock);
      g.add(box);
      return { box, side, lock, lockMat, hit: 0, deny: 0 };
    });
    const N = 4, dots = Array.from({ length: N }, () => { const d = dot(); g.add(d); return d; });
    const last = new Array(N).fill(-1);
    c.update = (t, dt) => {
      dots.forEach((d, k) => {
        const run = t * 0.45 + k / N, u = run % 1, cyc = Math.floor(run);
        const tb = tables[Math.floor(hash(k * 5 + cyc) * tables.length)];
        const bad = hash(k * 11 + cyc * 7) < 0.25;
        d.material = bad ? badMat : goodMat;
        const top = tb.box.position.y + 0.18 + 0.05;
        const bx = tb.box.position.x, bz = tb.box.position.z;
        let y, x = bx, z = bz, sc = 0.05;
        if (u < 0.5) y = 1.12 - (1.12 - top) * (u / 0.5) ** 2;
        else if (!bad) { y = top; sc *= Math.max(0, 1 - (u - 0.5) * 5); }
        else { const a = Math.min(1, (u - 0.5) / 0.3); y = top + Math.sin(a * Math.PI) * 0.35; x = bx + a * 0.5; z = bz + a * 0.3; sc *= 1 - a; }
        if (u >= 0.5 && last[k] !== cyc) { last[k] = cyc; if (bad) tb.deny = 1; else tb.hit = 1; }
        d.position.set(x, y, z);
        d.scale.setScalar(Math.max(sc, 1e-3));
      });
      tables.forEach((tb) => {
        tb.hit = Math.max(0, tb.hit - dt * 1.6);
        tb.deny = Math.max(0, tb.deny - dt * 1.4);
        tb.side.emissiveIntensity = tb.hit * 0.6;
        tb.lockMat.emissiveIntensity = tb.deny * 1.2;
        tb.lock.rotation.z = Math.sin(t * 40) * tb.deny * 0.35;
      });
    };
  }

  // 04 · Money: coins roll into a safe. Every so often one tries to go
  // through twice, and a barrier pops up and knocks the copy off the track.
  {
    const c = cases[3], g = c.inner;
    const metal = flat('#2b313c', { metalness: 0.6, roughness: 0.4 });
    const track = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.035, 0.22), metal);
    track.position.set(-0.3, 0.28, 0);
    g.add(track);
    [-0.1, 0.1].forEach((z) => { const r = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 0.02), flat('#5a6170', { metalness: 0.6, roughness: 0.4 })); r.position.set(-0.3, 0.31, z); g.add(r); });
    [-1.3, -0.3, 0.7].forEach((x) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), metal); leg.position.set(x, 0.14, 0); g.add(leg); });
    const safe = new THREE.Group();
    safe.add(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.62), flat('#323a47', { metalness: 0.65, roughness: 0.35 })));
    const door = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 24), flat('#454e5e', { metalness: 0.7, roughness: 0.3 }));
    door.rotation.x = Math.PI / 2; door.position.z = 0.32; safe.add(door);
    const dial = new THREE.Group();
    const spokeGeo = new THREE.BoxGeometry(0.03, 0.26, 0.02), gold = flat('#e8b85c', { metalness: 0.8, roughness: 0.3 });
    for (let k = 0; k < 3; k++) { const sp = new THREE.Mesh(spokeGeo, gold); sp.rotation.z = (k * Math.PI) / 3; dial.add(sp); }
    dial.position.z = 0.35; safe.add(dial);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.26, 0.06), new THREE.MeshBasicMaterial({ color: '#05060a' }));
    slot.position.set(-0.315, 0.1, 0); safe.add(slot);
    safe.position.set(1.15, 0.36, 0);
    g.add(safe);
    const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 20);
    coinGeo.rotateX(Math.PI / 2);
    const makeCoin = () => { const k = new THREE.Group(); k.add(new THREE.Mesh(coinGeo, gold)); g.add(k); return k; };
    const SPAWNS = [0, 1.4, 2.8], P = 5, SPEED = 0.9, X0 = -1.4, XEND = 0.84;
    const coins = SPAWNS.map(makeCoin), twin = makeCoin();
    const barrierMat = new THREE.MeshBasicMaterial({ color: '#ff5a4a' });
    const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.2), barrierMat);
    barrier.position.set(-0.6, 0.3, 0);
    g.add(barrier);
    const Y = 0.41, travel = (XEND - X0) / SPEED;
    const roll = (k, x, y, z, sc) => { k.position.set(x, y, z); k.rotation.z = -(x - X0) / 0.11; k.scale.setScalar(Math.max(sc, 1e-3)); };
    c.update = (t) => {
      const tc = t % P;
      coins.forEach((k, i) => {
        const age = (tc - SPAWNS[i] + P) % P;
        if (age < travel) roll(k, X0 + age * SPEED, Y, 0, Math.min(1, age * 5));
        else if (age < travel + 0.3) roll(k, XEND + (age - travel) * 0.2, Y, 0, 1 - (age - travel) / 0.3);
        else roll(k, X0, Y, 0, 0);
      });
      const ta = (tc - 3.1 + P) % P, hitAt = (-0.65 - X0) / SPEED;
      if (ta < hitAt) roll(twin, X0 + ta * SPEED, Y, 0, Math.min(1, ta * 5));
      else if (ta < hitAt + 0.8) {
        const a = (ta - hitAt) / 0.8;
        twin.position.set(-0.65 - a * 0.35, Y + Math.sin(a * Math.PI) * 0.25 - a * a * 0.5, a * 0.6);
        twin.rotation.set(a * 6, a * 3, 0);
        twin.scale.setScalar(Math.max(1 - a, 1e-3));
      } else roll(twin, X0, Y, 0, 0);
      const up = ss(tc, 3.7, 3.82) * (1 - ss(tc, 4.6, 4.8));
      barrier.scale.y = Math.max(up, 1e-3);
      barrier.position.y = 0.3 + up * 0.1;
      dial.rotation.z = t * 0.6;
    };
  }

  // 05 · Glue: an automation flow. A pulse runs from node to node; gears turn.
  {
    const c = cases[4], g = c.inner;
    const glyph = (bg, draw) => paintTex(128, 128, (x, w, h) => {
      x.fillStyle = bg; roundRectPath(x, 0, 0, w, h, 28); x.fill();
      x.strokeStyle = x.fillStyle = '#10131a'; x.lineWidth = 10; x.lineCap = x.lineJoin = 'round';
      draw(x, w, h);
    });
    const icons = [
      glyph('#e0a36a', (x) => { x.beginPath(); x.moveTo(72, 18); x.lineTo(38, 70); x.lineTo(64, 70); x.lineTo(54, 110); x.lineTo(90, 56); x.lineTo(64, 56); x.closePath(); x.fill(); }),
      glyph('#6fb3ff', (x) => { x.font = `800 58px ${BODY}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('{ }', 64, 66); }),
      glyph('#5fd4d4', (x) => { x.beginPath(); x.arc(64, 64, 36, 0, 7); x.moveTo(28, 64); x.lineTo(100, 64); x.moveTo(64, 28); x.bezierCurveTo(40, 50, 40, 78, 64, 100); x.moveTo(64, 28); x.bezierCurveTo(88, 50, 88, 78, 64, 100); x.stroke(); }),
      glyph('#7ee0a8', (x) => { x.lineWidth = 14; x.beginPath(); x.moveTo(34, 66); x.lineTo(56, 88); x.lineTo(96, 42); x.stroke(); }),
    ];
    const at = [[-1.1, 0.5, 0.15], [-0.3, 0.82, -0.25], [0.45, 0.45, 0.25], [1.15, 0.78, -0.15]].map((v) => new THREE.Vector3(...v));
    const nodeGeo = slabGeometry(0.44, 0.44, 0.11, 0.12, 0.015), nodeMat = flat('#1d2430', { metalness: 0.3, roughness: 0.5 });
    const nodes = at.map((p, i) => {
      const n = new THREE.Group();
      n.add(new THREE.Mesh(nodeGeo, nodeMat));
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: icons[i], transparent: true }));
      face.position.z = 0.08; n.add(face);
      n.position.copy(p);
      g.add(n);
      return n;
    });
    const tubeMat = flat('#4a5262', { metalness: 0.3, roughness: 0.5 });
    const links = at.slice(0, -1).map((a, i) => {
      const b = at[i + 1], mid = a.clone().add(b).multiplyScalar(0.5); mid.y += 0.3;
      const curve = new THREE.QuadraticBezierCurve3(a.clone().setX(a.x + 0.2), mid, b.clone().setX(b.x - 0.2));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.016, 6), tubeMat));
      const pulse = dot(); g.add(pulse);
      return { curve, pulse };
    });
    const gA = gear(0.2, 8, '#e0a36a'), gB = gear(0.13, 6, '#9aa0aa');
    gA.position.set(-0.55, 0.32, -0.75); gB.position.set(-0.55 + 0.2 + 0.13 + 0.05, 0.46, -0.75);
    gA.scale.setScalar(0.9); gB.scale.setScalar(0.9);
    g.add(gA, gB);
    c.update = (t) => {
      const ph = (t * 0.9) % (links.length + 1);
      links.forEach((l, i) => {
        const u = ph - i, on = u >= 0 && u < 1;
        l.curve.getPoint(on ? u : 0, l.pulse.position);
        l.pulse.scale.setScalar(on ? 0.05 : 1e-3);
      });
      nodes.forEach((n, i) => {
        const since = ph - i;
        const pop = since >= 0 && since < 0.35 ? Math.sin((since / 0.35) * Math.PI) : 0;
        n.scale.setScalar(1 + pop * 0.15);
        n.position.y = at[i].y + Math.sin(t * 1.1 + i) * 0.03;
      });
      gA.rotation.z = t * 0.8;
      gB.rotation.z = -t * 0.8 * (0.2 / 0.13) + 0.3;
    };
  }

  // 06 · Proof: a pipeline of checks lighting green one by one, then a tick.
  // Some runs fail at a check: red light, and a cross instead of the tick.
  {
    const c = cases[5], g = c.inner;
    const xs = [-1.1, -0.37, 0.37, 1.1];
    const pillarGeo = new THREE.BoxGeometry(0.3, 0.42, 0.3), pillarMat = flat('#3d4656', { metalness: 0.35, roughness: 0.5 });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: '#7a5a3a' }));
    rail.position.set(0, 0.12, 0.17); g.add(rail);
    const off = new THREE.Color('#3a3f48'), green = new THREE.Color('#5fe08a'), redC = new THREE.Color('#ff5a4a');
    const scanMat = new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0, depthWrite: false });
    const scanGeo = new THREE.TorusGeometry(0.23, 0.012, 6, 24);
    const checks = xs.map((x) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat); p.position.set(x, 0.21, 0); g.add(p);
      const lampMat = new THREE.MeshBasicMaterial({ color: off.clone() });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), lampMat); lamp.position.set(x, 0.51, 0); g.add(lamp);
      const scan = new THREE.Mesh(scanGeo, scanMat); scan.rotation.x = Math.PI / 2; scan.position.set(x, 0, 0); scan.visible = false; g.add(scan);
      return { lampMat, scan };
    });
    const badge = new THREE.Group();
    const badgeMat = new THREE.MeshBasicMaterial({ color: green.clone(), side: THREE.DoubleSide });
    badge.add(new THREE.Mesh(new THREE.CircleGeometry(0.2, 28), badgeMat));
    const ink = new THREE.MeshBasicMaterial({ color: '#0d1117' });
    const tick = new THREE.Group(), cross = new THREE.Group();
    const bar = (w, x, y, r, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.01), ink); m.position.set(x, y, 0.01); m.rotation.z = r; parent.add(m); };
    bar(0.12, -0.05, -0.02, -Math.PI / 4, tick); bar(0.22, 0.04, 0.01, Math.PI / 3.6, tick);
    bar(0.22, 0, 0, Math.PI / 4, cross); bar(0.22, 0, 0, -Math.PI / 4, cross);
    badge.add(tick, cross);
    badge.position.set(0, 0.95, 0.1);
    g.add(badge);
    const P = 6.5;
    c.update = (t) => {
      const cyc = Math.floor(t / P), tc = t % P;
      const failAt = hash(cyc * 17) < 0.3 ? 2 : -1;
      let showing = -1;
      checks.forEach((ck, k) => {
        const s0 = 0.4 + k * 0.9, s1 = s0 + 0.7;
        const reached = failAt < 0 || k <= failAt;
        if (reached && tc >= s0 && tc < s1) { showing = k; ck.scan.position.y = 0.04 + ((tc - s0) / 0.7) * 0.46; }
        const done = reached && tc >= s1;
        ck.lampMat.color.copy(done ? (k === failAt ? redC : green) : off);
      });
      checks.forEach((ck, k) => { ck.scan.visible = k === showing; });
      scanMat.opacity = showing >= 0 ? 0.9 : 0;
      const end = failAt < 0 ? 0.4 + 4 * 0.9 : 0.4 + (failAt + 1) * 0.9;
      const pop = ss(tc, end, end + 0.35) * (1 - ss(tc, P - 0.5, P - 0.1));
      badge.scale.setScalar(Math.max(pop, 1e-3));
      badgeMat.color.copy(failAt < 0 ? green : redC);
      tick.visible = failAt < 0; cross.visible = failAt >= 0;
      badge.rotation.y = Math.sin(t * 1.2) * 0.25;
    };
  }

  // The dots that fall from the open case to the layer below, and a warm
  // light inside the open case.
  const flowDots = Array.from({ length: 6 }, () => { const d = dot(); d.visible = false; tower.add(d); return d; });
  const caseLight = low ? null : new THREE.PointLight('#ffe2bd', 0, 5.5, 2);
  if (caseLight) tower.add(caseLight);

  /* ----- the runaway boat ----- */

  // A rowboat bobbing beside the Build island, a little sign on its stern.
  // Click it and it rows off the opposite way to the rest of the site, out
  // past the start, into open sea and fog, for as long as you let it.
  const BOAT_AT = new THREE.Vector3(-13, 0, -46);
  const BOAT_HEADING = new THREE.Vector3(-0.3, 0, 0.954).normalize();
  const BOAT_AT_PHONE = new THREE.Vector3(-6, 0, -46);
  const boat = new THREE.Group();
  const boatBody = new THREE.Group();
  boat.add(boatBody);
  {
    const wood = flat('#8a5a3a', { roughness: 0.85 }), woodDark = flat('#5b3a26', { roughness: 0.9 });
    // Hull: a box with its ends drawn in to points and its bottom narrowed.
    const hullGeo = new THREE.BoxGeometry(0.72, 0.26, 1.7, 1, 1, 8);
    const hp = hullGeo.attributes.position;
    for (let k = 0; k < hp.count; k++) {
      const z = hp.getZ(k) / 0.85, y = hp.getY(k);
      let w = 1 - Math.pow(Math.abs(z), 2.2) * 0.85;
      if (y < 0) w *= 0.6;
      hp.setX(k, hp.getX(k) * w);
      if (y > 0) hp.setY(k, y + Math.pow(Math.abs(z), 3) * 0.12);
    }
    hullGeo.computeVertexNormals();
    const hull = new THREE.Mesh(hullGeo, wood);
    hull.position.y = 0.1;
    const floor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 1.1), woodDark);
    floor.position.y = 0.2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 0.16), woodDark);
    seat.position.set(0, 0.27, 0.1);
    boatBody.add(hull, floor, seat);
    // The rower, facing the stern like rowers do.
    const coat = flat('#d9894f'), skin = flat('#6b4a35'), hat = flat('#2c3446');
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.36, 8), coat);
    torso.position.set(0, 0.47, 0.1);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), skin);
    head.position.set(0, 0.74, 0.1);
    const beanie = new THREE.Mesh(new THREE.SphereGeometry(0.105, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), hat);
    beanie.position.set(0, 0.76, 0.1);
    boatBody.add(torso, head, beanie);
    // Oars on pivots at the sides.
    const oarGeo = new THREE.CylinderGeometry(0.018, 0.018, 1.15, 6);
    oarGeo.rotateZ(Math.PI / 2);
    oarGeo.translate(0.45, 0, 0);
    const bladeGeo = new THREE.BoxGeometry(0.26, 0.015, 0.1);
    bladeGeo.translate(0.95, 0, 0);
    boat.userData.oars = [-1, 1].map((s) => {
      const pivot = new THREE.Group();
      pivot.position.set(0.3 * s, 0.33, 0.05);
      pivot.scale.x = s;
      const arm = new THREE.Group();
      arm.add(new THREE.Mesh(oarGeo, wood), new THREE.Mesh(bladeGeo, wood));
      pivot.add(arm);
      boatBody.add(pivot);
      return arm;
    });
    // A lantern on the bow, and the sign on a pole at the stern.
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffd59a' }));
    lantern.position.set(0, 0.42, 0.88);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 6), woodDark);
    pole.position.set(0, 0.55, -0.78);
    const signTex = paintTex(512, 160, (x, w, h) => {
      x.fillStyle = '#f1e6d2'; roundRectPath(x, 4, 4, w - 8, h - 8, 18); x.fill();
      x.strokeStyle = '#5b3a26'; x.lineWidth = 6; roundRectPath(x, 8, 8, w - 16, h - 16, 16); x.stroke();
      x.fillStyle = '#3a2416'; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = `800 46px ${DISPLAY}`; x.fillText('RUN AWAY', w / 2, 56);
      x.font = `700 38px ${DISPLAY}`; x.fillText('FROM VICTOR', w / 2, 112);
    });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.2), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    sign.position.set(0, 0.86, -0.78);
    sign.rotation.y = -Math.PI / 2;
    boat.userData.sign = sign;
    boatBody.add(lantern, pole, sign);
  }
  boat.position.copy(BOAT_AT);
  // Bow pointing the way it will row (+z is the bow).
  const BOAT_YAW = Math.atan2(BOAT_HEADING.x, BOAT_HEADING.z);
  const BOAT_REST = BOAT_YAW + 1.45; // resting side-on to the reader, sign facing them
  boat.rotation.y = BOAT_REST;
  boat.scale.setScalar(1.5);
  scene.add(boat);
  const escape = { on: false, k: 0, dist: 0, speed: 0, yaw: BOAT_REST };
  const WATER_STEP = 420 / seg;
  const MIST = new THREE.Color('#5a5566'), MIST_DAY = new THREE.Color('#e9e6e0');
  const UP = new THREE.Vector3(0, 1, 0), chaseUp = new THREE.Vector3(0, 3.4, 0), tmpC = new THREE.Color();
  const chase = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
  // Wind: pale streaks and spray blowing sideways past the boat, only out at sea.
  const WIND_N = low ? 90 : 220;
  const windPos = new Float32Array(WIND_N * 6), windSeed = [];
  for (let w = 0; w < WIND_N; w++) windSeed.push([Math.random() * 40 - 20, Math.random() * 6 + 0.2, Math.random() * 40 - 20, 0.6 + Math.random() * 1.4]);
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute('position', new THREE.BufferAttribute(windPos, 3));
  const windMat = new THREE.LineBasicMaterial({ color: '#dcd6e6', transparent: true, opacity: 0, depthWrite: false, fog: false });
  const wind = new THREE.LineSegments(windGeo, windMat);
  wind.frustumCulled = false; wind.visible = false;
  scene.add(wind);
  const WIND_DIR = new THREE.Vector3(1, 0, 0.25).normalize();

  /* ----- what can be pointed at and clicked ----- */

  // Each pickable root carries { kind, label, ... }. Raycasts walk up from the
  // mesh that was hit to the first ancestor with one.
  const pickables = [];
  function pickable(obj, info) {
    obj.userData.pick = Object.assign({ root: obj, base: obj.scale.x, near: 30 }, info);
    pickables.push(obj);
    return obj.userData.pick;
  }
  const appPicks = phones.map((ph, i) => pickable(ph, {
    kind: 'app', label: `${APPS[i].name} \u00b7 open`,
    href: APPS[i].id === 'contactsync' ? `/apps/${APPS[i].id}/?src=portfolio` : `/apps/${APPS[i].id}/`,
  }));
  const SITE_HREF = ['https://cladior.com', 'https://vantly.xyz', 'https://victor-folorunso.github.io/vi-studio/'];
  const sitePicks = frames.map((fr, i) => pickable(fr, { kind: 'site', label: `${SITES[i].name} \u00b7 visit \u2197`, href: SITE_HREF[i] }));
  const layerPicks = slabs.map((s, i) => pickable(s.group, { kind: 'layer', label: LAYERS[i][1], index: i, near: 40 }));
  pickable(blob, { kind: 'blob', label: 'Poke me' });
  pickable(boat, { kind: 'boat', label: 'Run away from Victor', near: 45 });
  pickable(dino, { kind: 'dino', label: 'Say hi', near: 70 });
  pickable(bulb, { kind: 'story', index: 0, label: 'Have an idea', noScale: true });
  pickable(person, { kind: 'story', index: 0, label: 'Have an idea' });
  pickable(board, { kind: 'story', index: 1, label: 'Sketch it again' });
  pickable(build, { kind: 'story', index: 2, label: 'Build it again', noScale: true });
  pickable(rocket, { kind: 'story', index: 3, label: 'Launch it', noScale: true });
  pickable(improvePhone, { kind: 'story', index: 4, label: 'Ship an update' });
  [gearA, gearB].forEach((g) => pickable(g, { kind: 'story', index: 4, label: 'Ship an update' }));
  pickable(cottage, { kind: 'cottage', label: 'Come inside', noScale: true, near: 70 });
  pickable(lighthouse, { kind: 'lighthouse', label: 'Flash the light', near: 40 });
  birds.forEach((b) => pickable(b, { kind: 'bird', label: 'Shoo', near: 45, noScale: true }));
  pickable(comet, { kind: 'comet', label: 'Make a wish', near: 1000, noScale: true });

  const SAY = {
    dino: ['Rawr! Hire Victor. Rawr!', 'Rawr means "ship it".', 'Built from 16 shapes, no 3D model.', 'I only eat leaves. And bugs in your code.', 'Rawr! Hire Victor. Rawr!'],
    story: [['Eureka!', 'Another idea.'], ['Sketching it again.', 'Version two.'], ['Rebuilding, block by block.', 'Compiles first time. Sure.'], ['3, 2, 1... liftoff!', 'Launched again.'], ['Update shipped.', 'Better every week.']],
    cottage: ["I'm not a nerd. Welcome to my cottage."],
    lighthouse: [
      'Lost at sea with an app idea? Follow the light to Victor.',
      'I spot bugs before they reach the shore.',
      'Flash! That was the signal to hire Victor.',
      'Ships sink. Victor\'s launches don\'t.',
    ],
  };
  const sayIdx = {};
  const say = (k, j) => {
    const a = j == null ? SAY[k] : SAY[k]?.[j], key = j == null ? k : k + j;
    if (!a) return;
    sayIdx[key] = ((sayIdx[key] ?? -1) + 1) % a.length;
    return a[sayIdx[key]];
  };
  const replay = [1, 1, 1, 1, 1];
  let cottageToy = 0;
  const toy = { poke: 0, shift: 0, flash: 0 };
  const tmpW = new THREE.Vector3();

  /* ----- layout: camera path, framing ----- */

  let W = 1, H = 1, wide = true;
  let posCurve, tgtCurve;

  function buildCurves() {
    const aspect = W / H;
    wide = aspect >= 0.95;
    // Phones: pull back. Squarer desktop windows: pull back a little so the scene clears the text panel.
    const distMul = wide ? 1 + Math.max(0, Math.min(0.35, (1.7 - aspect) * 0.45)) : 1.2 + Math.min(0.55, (0.95 - aspect) * 0.9);
    const pts = [], tgts = [];
    for (const k of KEYS) {
      const t = new THREE.Vector3(...k.tgt);
      const p = new THREE.Vector3(...k.pos).sub(t).multiplyScalar(distMul * (wide ? 1 : k.phoneFar || 1)).add(t);
      pts.push(p); tgts.push(t);
    }
    posCurve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
    tgtCurve = new THREE.CatmullRomCurve3(tgts, false, 'centripetal');
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    buildCurves();
    ffU.uScale.value = (H * renderer.getPixelRatio()) / 110;
  }
  resize();

  let lastW = W, lastH = H;
  const onResize = () => {
    // Phones resize the viewport when the address bar hides; ignore small height-only changes.
    const w = window.innerWidth, h = window.innerHeight;
    if (w === lastW && Math.abs(h - lastH) < 140 && matchMedia('(pointer: coarse)').matches) return;
    lastW = w; lastH = h;
    resize();
  };
  window.addEventListener('resize', onResize);

  /* ----- pointer: sway, hover and clicks ----- */

  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const ptr = { has: false, free: false, dirty: false };
  let hover = null, focusPick = null, hoverCheck = 0;
  const toNdc = (e) => ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);

  function hitTest() {
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects(pickables, true)) {
      let o = h.object;
      while (o && !o.userData.pick) o = o.parent;
      const pk = o?.userData.pick;
      if (pk && !pk.off && h.distance < pk.near) return pk;
    }
    return null;
  }

  // The blob keeps count. It tells a little story over the first pokes,
  // notices when it's being poked fast or after a long pause, and forgets
  // everything after a few quiet minutes.
  const POKES = [
    'Ouch.',
    'You poked me again.',
    'Why do you keep poking me?',
    "Yep, you're bored. Just hire me already. Get in touch is right there.",
    'Okay, really. Stop poking me.',
    'Wait... that tickles.',
    "Poke me again and I'll tell you a secret.",
    'Secret: you can shoo the birds on this site. Try it.',
    'Another one: my cottage is hidden somewhere out there.',
    'And you can make a wish on the shooting star.',
    "That's all my secrets. I'm just a blob now.",
    'Still poking? Victor likes persistence too.',
    'At this point you owe me a job offer.',
  ];
  const POKES_AFTER = [
    (n) => `Poke number ${n}. New personal best?`,
    () => 'Boing.',
    () => 'You could be reading about the apps instead.',
    (n) => `${n} pokes. I'm putting this on my CV.`,
    () => 'I bruise in colours, you know.',
    () => 'Fine. Poke away. I live here.',
  ];
  const RAPID = [
    'Whoa, whoa. One at a time.',
    'Are you speedrunning me?',
    (n, secs) => `${n} pokes in ${secs} seconds. Calm down.`,
    'Okay, drummer.',
    'My jelly needs a minute.',
  ];
  const YELPS = ['Oof.', 'Hey!', 'Ow.', 'Boing.', 'Eep.'];
  const poke = { n: 0, last: 0, streak: 0, streakStart: 0, rapid: 0, story: 0 };
  function pokeLine() {
    const now = performance.now(), gap = now - poke.last;
    if (gap > 4 * 60 * 1000) Object.assign(poke, { n: 0, streak: 0, rapid: 0, story: 0 });
    poke.last = now;
    poke.n++;
    // Fast pokes, under half a second apart, build a streak.
    if (gap < 450) poke.streak++;
    else { poke.streak = 1; poke.streakStart = now; }
    // In a fast burst the story waits (nobody can read it that fast): short
    // yelps, and every third poke a remark about the speed.
    if (poke.streak >= 3) {
      if (poke.streak % 3 === 0) {
        const r = RAPID[poke.rapid++ % RAPID.length];
        return typeof r === 'function' ? r(poke.streak, ((now - poke.streakStart) / 1000).toFixed(1)) : r;
      }
      return YELPS[(poke.streak + poke.n) % YELPS.length];
    }
    if (poke.story > 2 && gap > 25000 && gap <= 4 * 60 * 1000) return "Oh, you're back. Where were we?";
    const i = poke.story++;
    if (i < POKES.length) return POKES[i];
    return POKES_AFTER[(i - POKES.length) % POKES_AFTER.length](poke.n);
  }

  function activate(pk) {
    switch (pk.kind) {
      case 'app':
      case 'site':
        pk.root.getWorldPosition(tmpW);
        burst(tmpW, '#e0a36a', { size: pk.kind === 'app' ? 1.2 : 1.8, life: 0.55 });
        onPick({ href: pk.href, newTab: pk.kind === 'site' });
        break;
      case 'layer':
        slabs[pk.index].flash = 1;
        onPick({ layer: pk.index });
        break;
      case 'boat':
        if (!escape.on) onPick({ runaway: true });
        break;
      case 'blob':
        toy.poke = 1;
        toy.shift += 1;
        tmpW.set(hero.position.x, 0.35, hero.position.z);
        burst(tmpW, '#ffc890', { flat: true, size: 2.2, life: 1.2 });
        burst(tmpW, '#b48cff', { flat: true, size: 1.6, life: 1.1, delay: 0.15 });
        onPick(null, pokeLine());
        break;
      case 'dino':
        dinoState.roar = 1;
        head.getWorldPosition(tmpW);
        burst(tmpW, '#a8f0bc', { size: 0.7, life: 0.7 });
        burst(tmpW, '#a8f0bc', { size: 1.1, life: 0.8, delay: 0.2 });
        onPick(null, say('dino'));
        break;
      case 'lighthouse':
        toy.flash = 1;
        onPick(null, say('lighthouse'));
        break;
      case 'bird':
        flock.scatter = 1;
        break;
      case 'story':
        storyToy[pk.index] = 1;
        if (pk.index === 1 || pk.index === 2 || pk.index === 4) replay[pk.index] = 0;
        pk.root.getWorldPosition(tmpW);
        burst(tmpW, '#ffcf8a', { size: 0.9, life: 0.6 });
        onPick(null, say('story', pk.index));
        break;
      case 'cottage':
        cottageToy = 1;
        cottage.getWorldPosition(tmpW);
        burst(tmpW, '#ffd27a', { size: 1.4, life: 0.6 });
        onPick({ gallery: true }, say('cottage'));
        break;
      case 'comet':
        cometState.flare = 1;
        for (let i = 0; i < 6; i++) {
          const v = new THREE.Vector3((sr() - 0.5) * 140, -40 - sr() * 60, (sr() - 0.3) * 40);
          shoot(cometState.pos, v, { life: 1.4 + sr() * 0.8, len: 22 });
        }
        onPick({ wish: true }); // the page tells the wish, line by line
        break;
    }
  }

  // A click on nothing: the sky gets a shooting star, the water a ripple.
  function toyClick() {
    camera.updateMatrixWorld();
    ray.setFromCamera(ndc, camera);
    const o = ray.ray.origin, d = ray.ray.direction;
    if (d.y > 0.02) {
      camera.getWorldDirection(camFwd);
      camRight.crossVectors(camFwd, up).normalize();
      const from = o.clone().addScaledVector(d, 130);
      const vel = camRight.clone().multiplyScalar((ndc.x > 0.3 ? -1 : 1) * (70 + sr() * 30)).addScaledVector(up, -30 - sr() * 15);
      shoot(from, vel, { len: 14 });
    } else if (d.y < -0.01) {
      const k = (0.3 - o.y) / d.y;
      if (k > 0 && k < 70) {
        tmpW.copy(o).addScaledVector(d, k);
        burst(tmpW, '#ffd2a0', { flat: true, size: 1.5, life: 1.2 });
        burst(tmpW, '#ffd2a0', { flat: true, size: 0.9, life: 1.0, delay: 0.2 });
      }
    }
  }

  const onPointer = (e) => {
    pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
    pointer.ty = (e.clientY / window.innerHeight) * 2 - 1;
    if (e.pointerType === 'touch') return;
    toNdc(e);
    ptr.has = true;
    ptr.free = isFree(e.target);
    ptr.dirty = true;
  };
  const onLeave = () => { ptr.has = false; };
  const onClick = (e) => {
    if (e.button !== 0 || e.defaultPrevented || !isFree(e.target)) return;
    if (String(window.getSelection?.() || '').length) return;
    toNdc(e);
    const pk = hitTest();
    if (pk) activate(pk); else toyClick();
  };
  window.addEventListener('pointermove', onPointer, { passive: true });
  document.documentElement.addEventListener('mouseleave', onLeave);
  window.addEventListener('click', onClick);

  /* ----- the loop ----- */

  const clock = new THREE.Timer();
  const SNAP = /[?&]snap\b/.test(location.search); // testing: no camera easing
  const want = { pos: new THREE.Vector3(), tgt: new THREE.Vector3() };
  const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
  let t = 0, first = true, lastP = 0, speed = 0, side = 0, lift = 0;
  let frames60 = 0, frameSum = 0, tuned = false;
  const tmpV = new THREE.Vector3();

  function tick() {
    clock.update(); const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    U.uTime.value = t;

    const n = KEYS.length - 1;
    const p = THREE.MathUtils.clamp(getProgress() || 0, 0, n);
    posCurve.getPoint(p / n, want.pos);
    tgtCurve.getPoint(p / n, want.tgt);

    const i = Math.min(Math.floor(p), n - 1), f = p - i;
    const wantDay = isLight() ? 1 : 0;
    if (day !== wantDay) day = wantDay ? Math.min(1, day + dt / 1.6) : Math.max(0, day - dt / 1.6);
    mixSky(KEYS[i].sky, KEYS[i + 1].sky, f);
    U.uSunAmt.value = cur.sunAmt;
    U.uStars.value = cur.stars * (1 - day);
    renderer.toneMappingExposure = lerp(0.92, 1.3, day);
    U.uFogDensity.value = cur.fogD;
    scene.fog.color.copy(cur.fog);
    scene.fog.density = cur.fogD;
    scene.environmentIntensity = cur.env;
    hemi.color.copy(cur.hemiSky); hemi.groundColor.copy(cur.hemiGround); hemi.intensity = cur.hemiInt;
    sunLight.color.copy(cur.dirCol); sunLight.intensity = cur.dirInt;
    sunLight.position.copy(cur.sun).multiplyScalar(60);

    // Running away: the boat rows off and the camera follows it, the fog
    // closing in; coming back hands the camera to the scroll again.
    escape.k += ((escape.on ? 1 : 0) - escape.k) * damp(dt, escape.on ? 0.9 : 1.6);
    if (escape.on) {
      escape.speed = Math.min(2.2, escape.speed + dt * 0.5);
      escape.dist += escape.speed * dt;
      escape.yaw += (BOAT_YAW - escape.yaw) * damp(dt, 1.2);
    } else if (escape.k < 0.01 && escape.dist) {
      escape.dist = 0; escape.speed = 0; escape.yaw = BOAT_REST;
    }
    if (escape.k > 0.001) {
      const wob = Math.sin(t * 0.25) * 0.08;
      tmpW.copy(BOAT_HEADING).applyAxisAngle(UP, wob);
      chase.pos.copy(boat.position).addScaledVector(tmpW, -9).add(chaseUp);
      chase.tgt.copy(boat.position).addScaledVector(tmpW, 8).setY(0.2);
      want.pos.lerp(chase.pos, escape.k);
      want.tgt.lerp(chase.tgt, escape.k);
      const fd = lerp(cur.fogD, 0.05, escape.k);
      U.uFogDensity.value = fd; scene.fog.density = fd;
      tmpC.copy(cur.fog).lerp(tmpDay.lerpColors(MIST, MIST_DAY, day), escape.k * 0.6);
      U.uFogColor.value.copy(tmpC); scene.fog.color.copy(tmpC);
      // The sea follows along, on its own grid so the waves don't jump.
      const cx = camPos.x + BOAT_HEADING.x * 120, cz = camPos.z + BOAT_HEADING.z * 120;
      water.position.set(Math.round(cx / WATER_STEP) * WATER_STEP, 0, Math.round(cz / WATER_STEP) * WATER_STEP);
      // Gusts: the streaks race across and thin out between gusts.
      const gust = 0.55 + 0.45 * Math.sin(t * 0.7) * Math.sin(t * 0.23 + 1);
      wind.visible = true;
      windMat.opacity = 0.32 * escape.k * (0.5 + gust * 0.5);
      for (let w = 0; w < WIND_N; w++) {
        const sd = windSeed[w];
        sd[0] += dt * (9 + 10 * gust) * sd[3];
        if (sd[0] > 20) { sd[0] -= 40; sd[2] = Math.random() * 40 - 20; sd[1] = Math.random() * 6 + 0.2; }
        const x = boat.position.x + sd[0] * WIND_DIR.x - sd[2] * WIND_DIR.z;
        const z = boat.position.z + sd[0] * WIND_DIR.z + sd[2] * WIND_DIR.x;
        const len = 0.8 + 1.6 * gust * sd[3];
        windPos.set([x, sd[1], z, x - WIND_DIR.x * len, sd[1] + 0.05, z - WIND_DIR.z * len], w * 6);
      }
      windGeo.attributes.position.needsUpdate = true;
      escape.gust = gust;
    } else {
      if (water.position.x !== 0) water.position.set(0, 0, -90);
      if (wind.visible) wind.visible = false;
    }
    // Phones see less of the sea to the left: the boat waits nearer the island there.
    boat.position.copy(wide ? BOAT_AT : BOAT_AT_PHONE).addScaledVector(BOAT_HEADING, escape.dist);
    boat.rotation.y = escape.on || escape.dist ? escape.yaw : BOAT_REST;
    boat.userData.sign.rotation.y = -Math.PI / 2 - (Math.PI / 2) * escape.k; // turns to face the chase camera
    {
      const rate = escape.on ? 2.6 : 0.9, ph = t * rate;
      boat.userData.oars.forEach((arm) => {
        arm.rotation.y = Math.sin(ph) * 0.55;
        arm.rotation.z = -0.35 + Math.cos(ph) * 0.18;
      });
      boatBody.position.y = Math.sin(t * 1.4) * 0.04 + 0.02;
      const gw = escape.k * (escape.gust || 0); // the wind leans the boat and rocks it harder
      boatBody.position.y += Math.sin(t * 2.3) * 0.05 * escape.k;
      boatBody.rotation.z = Math.sin(t * 1.1) * (0.05 + 0.07 * escape.k) + gw * 0.09;
      boatBody.rotation.x = Math.sin(t * 0.9) * (0.03 + 0.05 * escape.k) - (escape.on ? 0.03 : 0);
      boat.userData.sign.rotation.z = Math.sin(t * 7.5) * 0.06 * gw; // sign rattles in gusts
    }

    const k = first || SNAP ? 1 : damp(dt, 6.5);
    camPos.lerp(want.pos, k);
    camTgt.lerp(want.tgt, k);
    pointer.x += (pointer.tx - pointer.x) * damp(dt, 3);
    pointer.y += (pointer.ty - pointer.y) * damp(dt, 3);

    camera.position.copy(camPos);
    camera.position.x += pointer.x * 0.35;
    camera.position.y -= pointer.y * 0.2;
    camera.lookAt(camTgt);
    sky.position.copy(camera.position);

    // Centre the scene in the room right of the words (edge = where they end).
    const edge = THREE.MathUtils.clamp(getTextEdge() || 0.5, 0, 0.72);
    const room = THREE.MathUtils.clamp(edge / 2, 0.1, 0.34);
    const wantSide = (wide ? lerp(KEYS[i].side, KEYS[i + 1].side, f) * room : 0) * (1 - escape.k);
    const wantLift = (wide ? 0 : 0.27 * (1 - (i === n - 1 ? f : 0))) * (1 - escape.k);
    side += (wantSide - side) * (first || SNAP ? 1 : damp(dt, 5));
    lift += (wantLift - lift) * (first || SNAP ? 1 : damp(dt, 5));
    camera.setViewOffset(W, H, -side * W, lift * H, W, H);

    // What's under the pointer (re-checked every few frames, as things move).
    if (ptr.has && (ptr.dirty || ++hoverCheck % 4 === 0)) {
      ptr.dirty = false;
      const pk = ptr.free ? hitTest() : null;
      if (pk !== hover) { hover = pk; onHover(pk ? pk.label : null); }
    } else if (!ptr.has && hover) { hover = null; onHover(null); }
    for (const o of pickables) {
      const pk = o.userData.pick;
      if (pk.noScale) continue;
      const on = pk === hover || pk === focusPick;
      const target = pk.base * (on ? (pk.kind === 'layer' ? 1.04 : 1.08) : 1);
      if (Math.abs(o.scale.x - target) > 1e-4) o.scale.setScalar(o.scale.x + (target - o.scale.x) * damp(dt, 10));
    }

    // How fast the reader is scrolling livens up the blob.
    const v = Math.abs(p - lastP) / Math.max(dt, 1e-3);
    lastP = p;
    speed += (Math.min(v, 1.5) - speed) * damp(dt, 4);

    // Stop 0
    if (p < 1.6) {
      blobU.uAmp.value = 0.15 + speed * 0.16 + toy.poke * 0.5;
      blobU.uPointer.value.set(pointer.x * 1.2, -pointer.y * 1.2, 1).normalize();
      blob.rotation.y += dt * 0.12;
      blob.rotation.x = Math.sin(t * 0.3) * 0.15;
      hero.position.y = 3.1 + Math.sin(t * 0.8) * 0.12;
      rings.forEach((r, j) => {
        const q = (t * 0.22 + j / rings.length) % 1;
        r.scale.setScalar(0.7 + q * 2.2);
        r.material.opacity = (1 - q) * 0.55;
      });
    }

    toy.poke = Math.max(0, toy.poke - dt * 1.3);
    blobU.uShift.value += (toy.shift - blobU.uShift.value) * damp(dt, 3);

    // The dinosaur: looks around, swings its tail, rears up when clicked.
    // The journey: each island plays its step as the camera arrives.
    if (p < S.apps + 0.5) {
      const sm = THREE.MathUtils.smoothstep;
      storyToy.forEach((v, j) => { storyToy[j] = Math.max(0, v - dt * 0.7); });
      replay.forEach((r, j) => { if (r < 1) replay[j] = Math.min(1, r + dt * 0.6); });
      const play = (j, k) => (replay[j] < 1 ? Math.min(k, replay[j]) : k);
      story.forEach((s, j) => { s.group.position.y = s.baseY + Math.sin(t * 0.6 + s.phase) * 0.06; });
      // 1 · the idea lights up
      const lit = Math.max(sm(p, 0.45, 1.0), storyToy[0]);
      bulbMat.emissiveIntensity = lit * (1.6 + storyToy[0] * 2) * (0.92 + Math.sin(t * 7) * 0.08 * lit);
      bulbHalo.material.opacity = lit * 0.75;
      rays.userData.mat.opacity = lit * 0.9;
      rays.rotation.z = t * 0.4;
      bulb.position.y = TOP + 2.05 + Math.sin(t * 1.8) * 0.06 + storyToy[0] * 0.25;
      bulb.scale.setScalar(1 + storyToy[0] * 0.35);
      // 2 · the sketch draws itself, the pencil follows the line
      const drawn = play(1, sm(p, 1.35, 2.0));
      if (Math.abs(drawn - sketchDrawn) > 0.002) { drawSketch(drawn); sketchDrawn = drawn; }
      pencil.position.set(sketchTip[0] / 640 * 2.0 - 1.0, 0.675 - sketchTip[1] / 440 * 1.35, 0.12);
      pencil.visible = drawn > 0.01 && drawn < 0.995;
      // 3 · blocks fly together into a phone
      const built = play(2, sm(p, 2.3, 3.0));
      if (Math.abs(built - buildShown) > 0.002) { placeBlocks(built); buildShown = built; }
      build.rotation.y = faceCam + Math.sin(t * 0.5) * 0.12;
      // 4 · the rocket hovers, ready; a click sends it up and back
      const ready = sm(p, 3.55, 4.0);
      const fly = storyToy[3] > 0 ? Math.sin((1 - storyToy[3]) * Math.PI) * 7 : 0;
      rocket.position.y = TOP + 0.12 + ready * (0.35 + Math.sin(t * 2.2) * 0.08) + fly;
      rocket.rotation.z = Math.sin(t * 3.1) * 0.02 * ready;
      const thrust = Math.max(ready, storyToy[3] > 0 ? 1.6 : 0);
      flame.scale.set(1, thrust * (0.85 + Math.sin(t * 31) * 0.15), 1);
      flameIn.scale.set(0.55, thrust * 0.6 * (0.9 + Math.sin(t * 23) * 0.1), 0.55);
      flame.visible = flameIn.visible = thrust > 0.02;
      puffs.forEach((pf) => {
        const k = (pf.k + t * 0.35) % 1;
        pf.s.position.set(Math.cos(pf.a) * (0.2 + k * 0.9), TOP + 0.15 + k * 0.25, Math.sin(pf.a) * (0.2 + k * 0.9));
        pf.s.scale.setScalar(0.3 + k * 0.7);
        pf.s.material.opacity = thrust * (1 - k) * 0.35;
      });
      // 5 · bars grow, gears turn, the arrow points up
      const grown = play(4, sm(p, 4.35, 5.0));
      if (Math.abs(grown - chartShown) > 0.004) { drawChart(grown); chartShown = grown; }
      const spin = t * (0.6 + storyToy[4] * 6) * (0.3 + grown);
      gearA.rotation.z = spin;
      gearB.rotation.z = -spin * (0.36 / 0.22) + 0.2;
      arrow.position.y = TOP + 1.35 + grown * 0.25 + Math.sin(t * 2) * 0.05;
      arrow.scale.setScalar(0.4 + grown * 0.6);
      // the spark runs ahead of the camera, island to island
      const reach = THREE.MathUtils.clamp((p - 0.6) / 4.4, 0, 1);
      sparkMat.uniforms.uReach.value = reach;
      sparkCurve.getPointAt(Math.min(0.999, reach), spark.position);
      spark.visible = reach > 0.001 && reach < 0.999;
      spark.scale.setScalar(0.7 + Math.sin(t * 9) * 0.12);
    }

    // The cottage: smoke from the chimney, windows warm at sunrise.
    if (p > S.story + 2.5 && p < S.apps + 0.8) {
      smoke.forEach((sm2) => {
        const k = (sm2.k + t * 0.12) % 1;
        sm2.s.position.set(0.38 + Math.sin(k * 6 + t) * 0.08 * k, 1.45 + k * 1.4, -0.2 - k * 0.3);
        sm2.s.scale.setScalar(0.25 + k * 0.6);
        sm2.s.material.opacity = (1 - k) * 0.3;
      });
      const glowK = 0.85 + Math.sin(t * 5.3) * 0.05 + Math.sin(t * 2.1) * 0.05 + cottageToy * 0.6;
      windowMat.color.setRGB(1 * glowK, 0.82 * glowK, 0.48 * glowK);
      cottageToy = Math.max(0, cottageToy - dt * 0.8);
      cottage.scale.setScalar((1 + cottageToy * 0.06));
    }

    if (p > S.how - 1.2 && p < S.how + 0.9) {
      dinoState.roar = Math.max(0, dinoState.roar - dt * 0.7);
      const e = dinoState.roar > 0 ? Math.sin(Math.PI * (1 - dinoState.roar)) : 0;
      neck.rotation.z = Math.sin(t * 0.55) * 0.07 + e * 0.42;
      neck.rotation.y = Math.sin(t * 0.31) * 0.3 + pointer.x * 0.2;
      head.rotation.z = -0.15 + Math.sin(t * 1.2) * 0.08 + e * 0.5;
      tail.rotation.y = Math.sin(t * 1.1) * 0.22 + e * Math.sin(t * 18) * 0.25;
      dino.position.y = dinoState.base + e * Math.abs(Math.sin(t * 12)) * 0.06;
    }

    // Birds circle the first islands; a click scatters them for a while.
    if (p < S.apps + 1) {
      flock.scatter = Math.max(0, flock.scatter - dt * 0.3);
      const a = t * 0.055;
      flockCenter.set(Math.sin(a) * 15, 8.6 + Math.sin(t * 0.21) * 0.7, -20 + Math.cos(a) * 17);
      flockDir.set(Math.cos(a) * 15, 0, -Math.sin(a) * 17);
      const yaw = Math.atan2(flockDir.x, flockDir.z);
      const spread = 1 + flock.scatter * 3.5;
      for (const b of birds) {
        const d = b.userData;
        tmpV.copy(d.off).multiplyScalar(spread);
        tmpV.x += Math.sin(t * 0.7 + d.wob) * 0.6;
        tmpV.y += Math.sin(t * 1.1 + d.wob) * 0.35 + flock.scatter * 2.5 * Math.sin(d.wob);
        tmpV.applyAxisAngle(up, yaw);
        b.position.copy(flockCenter).add(tmpV);
        b.rotation.set(0, yaw, Math.sin(t * 0.5 + d.wob) * 0.25);
        const fl = Math.sin(t * (d.flap + flock.scatter * 10) + d.phase);
        d.wl.rotation.z = fl * 0.7;
        d.wr.rotation.z = -fl * 0.7;
      }
    }

    // Stop 1
    if (p > S.apps - 0.8 && p < S.apps + 1.4) {
      phones.forEach((ph) => {
        const d = ph.userData;
        ph.position.y = d.baseY + Math.sin(t * 0.9 + d.phase) * 0.08;
        ph.rotation.y = d.baseRotY + pointer.x * 0.18;
        ph.rotation.x = -pointer.y * 0.12 + Math.sin(t * 0.7 + d.phase) * 0.03;
      });
    }

    // Stop 2
    if (p > S.sites - 0.8 && p < S.sites + 1.4) {
      frames.forEach((fr) => {
        const d = fr.userData;
        fr.position.y = d.baseY + Math.sin(t * 0.7 + d.phase) * 0.07;
        fr.rotation.y = d.baseRotY + pointer.x * 0.12;
        fr.rotation.x = -pointer.y * 0.08;
      });
    }

    // The stack: the layer at the camera opens into its glass case; the ones
    // above lift away and the ones below sink to make room.
    const LAST = slabs.length - 1;
    if (p > S.stack - 1.6 && p < S.stack + LAST + 1.6) {
      const f = THREE.MathUtils.clamp(p - S.stack, 0, LAST);
      const out = Math.max(S.stack - p, p - (S.stack + LAST), 0);
      const w = 1 - THREE.MathUtils.smoothstep(out, 0, 0.85);
      let lightY = null;
      slabs.forEach((s, j) => {
        const d = f - j, c = cases[j];
        const shift = w * (2.3 * THREE.MathUtils.smoothstep(d, 0, 1) - 0.7 * THREE.MathUtils.smoothstep(-d, 0, 1));
        const want = w * (1 - THREE.MathUtils.smoothstep(Math.abs(d), 0.12, 0.7));
        c.open += (want - c.open) * damp(dt, 5);
        s.flash = Math.max(0, (s.flash || 0) - dt * 0.6);
        const pk = s.group.userData.pick;
        const near = Math.max(c.open * 0.45, s.flash, pk === hover || pk === focusPick ? 0.8 : 0);
        s.mat.emissiveIntensity = lerp(s.mat.emissiveIntensity, near * 0.22, damp(dt, 6));
        s.edgeMat.opacity = lerp(s.edgeMat.opacity, 0.35 + near * 0.65, damp(dt, 6));
        s.group.position.y = s.y + shift + Math.sin(t * 0.8 + s.phase) * 0.05 * (1 - c.open);
        const o = c.open, vis = o > 0.01;
        c.root.visible = vis;
        if (vis) {
          const pop = 1 - (1 - o) ** 3;
          c.shell.scale.set(1, Math.max(pop, 1e-3), 1);
          c.inner.scale.setScalar(Math.max(THREE.MathUtils.smoothstep(o, 0.25, 1), 1e-3));
          c.glassMat.opacity = 0.09 * o;
          c.rimMat.opacity = 0.75 * o;
          c.update(t, dt);
          if (o > 0.5) lightY = s.group.position.y;
        } else if (c.shell.scale.y > 1e-3) {
          c.shell.scale.set(1, 1e-3, 1);
          c.inner.scale.setScalar(1e-3);
        }
      });
      layPoles((j) => (cases[j].root.visible ? CASE_H * cases[j].shell.scale.y : 0));
      polesMoved = true;
      if (caseLight) {
        caseLight.intensity = lightY == null ? 0 : 7 * w;
        if (lightY != null) caseLight.position.set(0, lightY + 1.7, 0.9);
      }
      // Dots fall from the open case to the layer below.
      const a = Math.round(f);
      const showFlow = w > 0.4 && a < LAST && Math.abs(f - a) < 0.3;
      flowDots.forEach((dd, k) => {
        dd.visible = showFlow;
        if (!showFlow) return;
        const top = slabs[a].group.position.y - 0.3, bottom = slabs[a + 1].group.position.y + SLAB_TOP + 0.05;
        const u = (t * 0.55 + k / flowDots.length) % 1;
        dd.position.set((hash(k * 3) - 0.5) * 0.5, top + (bottom - top) * u * u, (hash(k * 9) - 0.5) * 0.4);
        dd.scale.setScalar(0.04 * Math.sin(Math.PI * u) + 1e-3);
      });
    } else if (polesMoved) {
      polesMoved = false;
      slabs.forEach((s, j) => { s.group.position.y = s.y; cases[j].open = 0; cases[j].root.visible = false; cases[j].shell.scale.set(1, 1e-3, 1); cases[j].inner.scale.setScalar(1e-3); });
      flowDots.forEach((dd) => { dd.visible = false; });
      layPoles(() => 0);
      if (caseLight) caseLight.intensity = 0;
    }

    // Stop 5: the beam turns; a click makes it race and flare.
    toy.flash = Math.max(0, toy.flash - dt * 0.5);
    beamPivot.rotation.y += dt * (0.55 + toy.flash * 7);
    coneMat.uniforms.uColor.value.set('#ffd9a0').multiplyScalar(1 + toy.flash * 1.6);
    lampMat.color.set('#ffe2b0').multiplyScalar(1 + toy.flash * 2);

    // The comet: only in the night sky.
    const ca = THREE.MathUtils.smoothstep(cur.stars, 0.45, 0.9);
    comet.visible = ca > 0.01;
    comet.userData.pick.off = ca < 0.3;
    if (comet.visible) {
      cometState.flare = Math.max(0, cometState.flare - dt * 0.8);
      const glow = ca * (1 + cometState.flare * 1.4);
      cometTail.material.uniforms.uAlpha.value = glow * 0.85;
      cometTail2.material.uniforms.uAlpha.value = glow * 0.45;
      aimTail(cometTail, cometState.pos, cometState.dir, 120, 15);
      aimTail(cometTail2, cometState.pos, dustDir, 85, 12);
      cometHead.position.copy(cometState.pos);
      cometHead.material.opacity = Math.min(1, glow);
      cometHead.scale.setScalar(13 + cometState.flare * 10);
      cometHit.position.copy(cometState.pos);
    }

    // Shooting stars: now and then at night, and wherever the sky is clicked.
    if (cur.stars > 0.5 && t > nextShoot) { shootAhead(sr); nextShoot = t + 5 + sr() * 9; }
    for (const s of stars) {
      if (s.t >= s.life) continue;
      s.t += dt;
      s.pos.addScaledVector(s.vel, dt);
      s.m.material.uniforms.uAlpha.value = Math.sin(Math.PI * Math.min(1, s.t / s.life)) * 1.3;
      tmpV.copy(s.vel).negate();
      aimTail(s.m, s.pos, tmpV, s.len, 0.55);
      if (s.t >= s.life) s.m.visible = false;
    }

    // Ripples and rings from clicks.
    for (const b of bursts) {
      if (b.t >= b.life) { b.m.visible = false; continue; }
      b.t += dt;
      if (b.t < 0) continue;
      const q = Math.min(1, b.t / b.life);
      b.m.visible = true;
      b.m.scale.setScalar(b.size * (0.25 + q * 1.9));
      b.m.material.opacity = (1 - q) * (1 - q) * 0.9;
      if (b.flat) b.m.rotation.set(-Math.PI / 2, 0, 0);
      else b.m.quaternion.copy(camera.quaternion);
    }

    for (const fl of floaters) {
      fl.obj.position.y = fl.baseY + Math.sin(t * 0.5 + fl.phase) * fl.amp;
      fl.obj.rotation.y += fl.spin * dt;
    }

    renderer.render(scene, camera);

    if (first) {
      first = false;
      onReady?.();
    }

    // If the device struggles, render fewer pixels (once).
    if (!tuned && t > 2) {
      frameSum += dt; frames60++;
      if (frames60 >= 90) {
        tuned = true;
        if (frameSum / frames60 > 1 / 40 && dpr > 1) {
          dpr = Math.max(1, dpr - 0.5);
          renderer.setPixelRatio(dpr);
          resize();
        }
      }
    }
  }

  await renderer.compileAsync(scene, camera).catch(() => {});

  const onVisibility = () => {
    if (document.hidden) renderer.setAnimationLoop(null);
    else { clock.update(); renderer.setAnimationLoop(tick); }
  };
  document.addEventListener('visibilitychange', onVisibility);
  renderer.setAnimationLoop(tick);

  // ?debug in the address bar exposes the camera for testing.
  if (/[?&]debug\b/.test(location.search)) window.__world = {
    camera, renderer, get fps() { return 1 / Math.max(1e-3, clock.getDelta()); },
    hit(cx, cy) { toNdc({ clientX: cx, clientY: cy }); return hitTest()?.label ?? null; },
  };

  return {
    destroy() {
      renderer.setAnimationLoop(null);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onPointer);
      window.removeEventListener('click', onClick);
      document.documentElement.removeEventListener('mouseleave', onLeave);
      document.removeEventListener('visibilitychange', onVisibility);
      renderer.dispose();
    },
    loaded: Promise.all(ready),
    // Light up the 3D twin of a list item the reader is pointing at.
    // Rowing away into the fog, and back.
    runAway() { escape.on = true; },
    comeBack() { escape.on = false; },
    get distance() { return escape.dist; },
    focus(kind, index) {
      const list = { app: appPicks, site: sitePicks, layer: layerPicks }[kind];
      focusPick = (list && index != null && list[index]) || null;
    },
  };
}
