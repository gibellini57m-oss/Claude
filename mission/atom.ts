// Scène signature de Mission Control, en plein écran :
// un atome fait de milliers de points lumineux (nucléons, trois couches électroniques, électrons
// depuis |ψ|²), dressé au-dessus d'une surface d'eau en points qui ondule et le reflète.
// Chargée à part (atom.js) pour que la page s'affiche avant la 3D.
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  NormalBlending,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  Vector3,
  WebGLRenderer,
} from "three";

export interface AtomPalette {
  ink: string; // couleur principale des points
  accent: string; // électrons, nuage
  violet: string;
  water: string;
  light: boolean;
}

export interface AtomOptions {
  palette: AtomPalette;
  reduced: boolean;
  /** Éléments HTML placés en orbite autour de l'atome ; progress() ∈ [0,1] (défilement). */
  orbit?: { els: HTMLElement[]; progress: () => number };
  onReady?: () => void;
}

const VERT = /* glsl */ `
uniform float uTime, uSize, uPR, uWobble, uWaterY, uFloor, uFall;
attribute float aScale;
attribute float aPhase;
attribute float aMix;
varying float vAlpha;
varying float vMix;
void main() {
  vec3 p = position;
  vMix = aMix;
  if (uFall > 0.0) {
    // Colonne qui tombe : chaque point descend puis repart du haut.
    float y = mod(aPhase * 7.0 + uTime * 0.55 * (0.7 + aScale * 0.4), uFall);
    p.xz *= 0.35 + 1.4 * (y / uFall) * (y / uFall);
    p.y = -y;
  } else {
    p += normalize(p + 1e-4) * sin(uTime * 1.3 + aPhase) * 0.012;
  }
  vec4 w = modelMatrix * vec4(p, 1.0);
  // Reflet : ondulation horizontale et fondu sous la surface.
  w.x += sin(w.y * 7.0 + uTime * 1.8 + w.z) * 0.05 * uWobble;
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale * uPR / -mv.z;
  vAlpha = (0.6 + 0.4 * sin(uTime * 1.7 + aPhase * 3.0));
  if (uFall > 0.0) vAlpha *= smoothstep(0.0, 0.15, -p.y / uFall) * smoothstep(1.0, 0.8, -p.y / uFall);
  if (uWobble > 0.0) vAlpha *= smoothstep(uFloor, uWaterY, w.y) * 0.7;
}`;

const WATER_VERT = /* glsl */ `
uniform float uTime, uSize, uPR;
uniform vec2 uCenter;
varying float vAlpha;
varying float vMix;
void main() {
  vec3 p = position;
  float r = length(p.xz - uCenter);
  // Ondes concentriques nées sous la colonne, plus une houle lente.
  float ring = sin(r * 3.1 - uTime * 1.9);
  float h = ring * 0.08 * exp(-r * 0.1)
          + sin(p.x * 0.8 + uTime * 0.55) * 0.025
          + sin(p.z * 1.25 - uTime * 0.7) * 0.02;
  p.y += h;
  vMix = clamp(r / 9.0, 0.0, 1.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPR / -mv.z;
  vAlpha = (0.12 + 0.88 * smoothstep(0.55, 1.0, ring) * exp(-r * 0.07) + exp(-r * 0.5) * 0.5) * smoothstep(15.0, 4.0, length(p.xz - uCenter));
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColor2;
uniform float uOpacity;
varying float vAlpha;
varying float vMix;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(mix(uColor, uColor2, vMix), a * vAlpha * uOpacity);
}`;

function rand() {
  return Math.random();
}
function gauss() {
  return Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.2832 * rand());
}

function pointsGeometry(pts: number[], scales: number[], mixes?: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
  g.setAttribute("aScale", new BufferAttribute(new Float32Array(scales), 1));
  g.setAttribute("aPhase", new BufferAttribute(new Float32Array(scales.map(() => rand() * 6.2832)), 1));
  g.setAttribute("aMix", new BufferAttribute(new Float32Array(mixes || scales.map(() => 0)), 1));
  return g;
}

function mount(canvas: HTMLCanvasElement, opts: AtomOptions): () => void {
  const { palette: P, reduced } = opts;
  const mobile = matchMedia("(max-width: 760px)").matches;
  const q = mobile ? 0.5 : 1; // densité
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: "high-performance" });
  const pr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
  renderer.setPixelRatio(pr);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 100);
  const lookAt = new Vector3(0, 0.6, 0);

  const blending = P.light ? NormalBlending : AdditiveBlending;
  const mat = (color: string, size: number, opacity: number, wobble = 0, color2 = color) =>
    new ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      blending,
      uniforms: {
        uTime: { value: 0 },
        uSize: { value: size },
        uPR: { value: pr },
        uOpacity: { value: opacity },
        uColor: { value: new Color(color) },
        uColor2: { value: new Color(color2) },
        uWobble: { value: wobble },
        uFall: { value: 0 },
        uWaterY: { value: -1.45 },
        uFloor: { value: -4.2 },
      },
    });
  const mats: ShaderMaterial[] = [];
  const track = <T extends ShaderMaterial>(m: T) => (mats.push(m), m);

  // ── L'atome ──
  const atom = new Group();
  const A = { y: 2.6 };

  // Noyau : amas de nucléons (protons cyan, neutrons violets), chacun une petite boule de points.
  {
    const p: number[] = [], s: number[] = [], m: number[] = [];
    const N = 16, golden = Math.PI * (3 - Math.sqrt(5));
    for (let k = 0; k < N; k++) {
      // Répartition compacte : spirale de Fibonacci sur deux couches.
      const inner = k < 4, idx = inner ? k : k - 4, cnt = inner ? 4 : N - 4, R0 = inner ? 0.14 : 0.36;
      const y = 1 - (2 * (idx + 0.5)) / cnt, rr = Math.sqrt(1 - y * y), th = idx * golden + (inner ? 0.6 : 0);
      const cx = Math.cos(th) * rr * R0, cy = y * R0, cz = Math.sin(th) * rr * R0;
      const proton = k % 2 === 0;
      for (let i = 0; i < 320 * q; i++) {
        const r = 0.19 * Math.cbrt(rand()), u = rand() * 2 - 1, ph = rand() * 6.2832, kk = Math.sqrt(1 - u * u);
        p.push(cx + r * kk * Math.cos(ph), cy + r * u, cz + r * kk * Math.sin(ph));
        s.push(0.5 + rand() * 0.8);
        m.push(proton ? 0 : 1);
      }
    }
    atom.add(new Points(pointsGeometry(p, s, m), track(mat(P.accent, 44, P.light ? 0.7 : 0.85, 0, P.violet))));
  }
  // Halo léger autour du noyau.
  {
    const p: number[] = [], s: number[] = [], m: number[] = [];
    for (let i = 0; i < 6000 * q; i++) {
      let r = 0;
      for (let j = 0; j < 3; j++) r -= Math.log(rand() + 1e-9);
      r *= 0.38;
      const u = rand() * 2 - 1, ph = rand() * 6.2832, kk = Math.sqrt(1 - u * u);
      p.push(r * kk * Math.cos(ph), r * u, r * kk * Math.sin(ph));
      s.push(0.25 + rand() * 0.5);
      m.push(Math.min(1, r / 2.4));
    }
    atom.add(new Points(pointsGeometry(p, s, m), track(mat(P.accent, 40, P.light ? 0.3 : 0.32, 0, P.violet))));
  }

  // Couches électroniques : trois anneaux de poussière inclinés.
  const rings = [
    { a: 3.1, b: 1.15, rot: [0.35, 0, 0.5] },
    { a: 3.1, b: 1.15, rot: [-0.4, 0.2, -0.62] },
    { a: 2.7, b: 2.7, rot: [1.3, 0.2, 0.08] },
  ];
  const ringGroups = rings.map((rg) => {
    const p: number[] = [], s: number[] = [], m: number[] = [];
    const n = 9000 * q;
    for (let i = 0; i < n; i++) {
      const t = rand() * 6.2832, w = i % 5 === 0 ? 0.09 : 0.03; // cœur fin + voile diffus
      p.push(Math.cos(t) * rg.a + gauss() * w, Math.sin(t) * rg.b + gauss() * w, gauss() * w);
      s.push(0.3 + rand() * 0.55);
      m.push(0.5 + 0.5 * Math.sin(t * 2 + rg.rot[2] * 3));
    }
    const g = new Group();
    g.rotation.set(rg.rot[0], rg.rot[1], rg.rot[2]);
    g.add(new Points(pointsGeometry(p, s, m), track(mat(P.accent, 40, P.light ? 0.5 : 0.62, 0, P.violet))));
    atom.add(g);
    return g;
  });

  // Électrons : un point vif + une traînée, mis à jour à chaque image.
  const TR = 34;
  const eGeo = pointsGeometry(new Array(rings.length * TR * 3).fill(0), Array.from({ length: rings.length * TR }, (_, i) => ((TR - (i % TR)) / TR) ** 1.4 * 2.2), Array.from({ length: rings.length * TR }, (_, i) => Math.min(1, (i % TR) / 6)));
  const ePos = eGeo.attributes.position as BufferAttribute;
  const electrons = new Points(eGeo, track(mat(P.light ? P.accent : P.ink, 70, 1, 0, P.accent)));
  atom.add(electrons);

  atom.position.y = A.y;
  scene.add(atom);

  // Colonne de particules : du lobe inférieur jusqu'à l'eau, d'où partent les ondes.
  const colTop = A.y - 1.2;
  {
    const p: number[] = [], s: number[] = [], m: number[] = [];
    for (let i = 0; i < 5000 * q; i++) {
      p.push(gauss() * 0.2, 0, gauss() * 0.22);
      s.push(0.3 + rand() * 0.7);
      m.push(rand() * 0.6);
    }
    const cm = track(mat(P.accent, 46, P.light ? 0.55 : 0.75, 0, P.violet));
    cm.uniforms.uFall.value = colTop + 1.45;
    const col = new Points(pointsGeometry(p, s, m), cm);
    col.position.y = colTop;
    scene.add(col);
  }
  const ringIdx = ringGroups.map((g) => atom.children.indexOf(g));

  // Reflet de l'atome dans l'eau : même nuage, retourné et ondulant.
  const reflection = atom.clone(true);
  reflection.traverse((o) => {
    if (o instanceof Points) {
      const m = (o.material as ShaderMaterial).clone();
      m.uniforms.uWobble.value = 1;
      m.uniforms.uColor2.value = (o.material as ShaderMaterial).uniforms.uColor2.value;
      m.uniforms.uOpacity.value *= P.light ? 0.25 : 0.32;
      o.material = track(m);
    }
  });
  reflection.scale.y = -1;
  const reflRings = ringIdx.map((i) => reflection.children[i]);
  reflection.position.y = -1.45 * 2 - A.y;
  scene.add(reflection);

  // ── L'eau : grille de points qui ondule ──
  const water = (() => {
    const p: number[] = [];
    const nx = Math.round(230 * Math.sqrt(q)), nz = Math.round(130 * Math.sqrt(q));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = (i / (nx - 1) - 0.5) * 30, z = -12 + (j / (nz - 1)) * 18;
        p.push(x + (rand() - 0.5) * 0.08, -1.45, z + (rand() - 0.5) * 0.08);
      }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
    const m = track(
      new ShaderMaterial({
        vertexShader: WATER_VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        blending,
        uniforms: {
          uTime: { value: 0 },
          uSize: { value: 46 },
          uPR: { value: pr },
          uOpacity: { value: P.light ? 0.6 : 0.95 },
          uColor: { value: new Color(P.accent) },
          uColor2: { value: new Color(P.violet) },
          uCenter: { value: [0, 0] },
        },
      }),
    );
    return new Points(g, m);
  })();
  scene.add(water);

  // Poussière lointaine pour la profondeur.
  {
    const p: number[] = [], s: number[] = [];
    for (let i = 0; i < 700 * q; i++) {
      p.push((rand() - 0.5) * 40, rand() * 14 - 1, -8 - rand() * 20);
      s.push(0.4 + rand() * 0.6);
    }
    scene.add(new Points(pointsGeometry(p, s), track(mat(P.ink, 50, P.light ? 0.25 : 0.4))));
  }

  // ── Interaction : la souris déplace doucement la caméra ──
  const target = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    target.x = (e.clientX / innerWidth - 0.5) * 2;
    target.y = (e.clientY / innerHeight - 0.5) * 2;
    onDragMove(e);
  };

  if (!reduced) addEventListener("pointermove", onMove, { passive: true });

  // Placement : atome à droite sur grand écran (le texte est à gauche), centré sur mobile.
  let baseX = 0, dist = 10;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const wide = w / h > 1.15;
    vw = w;
    vh = h;
    wideView = wide;
    baseX = 0;
    dist = wide ? 13 : 13 / Math.max(w / h, 0.5) ** 0.7;
    camera.updateProjectionMatrix();
    if (!running) frame(performance.now(), true);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let running = false, visible = true, raf = 0, last = performance.now(), t = reduced ? 2 : 0, ready = false;
  const born = performance.now();
  const cam = { x: 0, y: 0 };

  // ── Pastilles HTML en orbite : projetées depuis la 3D, masquées quand elles passent derrière ──
  const orbit = opts.orbit;
  const ov = new Vector3(), oc = new Vector3();
  let vw = 1, vh = 1, wideView = true;
  function placeOrbiters() {
    if (!orbit) return;
    const pr0 = Math.min(1, Math.max(0, orbit.progress()));
    const e = pr0 * pr0 * (3 - 2 * pr0);
    const n = orbit.els.length;
    const Rmax = wideView ? 4.9 : 2.3;
    oc.set(0, A.y, 0).applyMatrix4(camera.matrixWorldInverse);
    orbit.els.forEach((el, i) => {
      const a = t * 0.1 + pr0 * 1.4 + (i / n) * 6.2832;
      const r = 0.6 + (Rmax - 0.6) * e;
      ov.set(Math.cos(a) * r, (i % 2 ? 0.35 : -0.3) * e, Math.sin(a) * r);
      ov.applyAxisAngle(AX, 0.22).add(ATOM_C);
      const cz = ov.clone().applyMatrix4(camera.matrixWorldInverse).z;
      const behind = (oc.z - cz) / r; // > 0 : plus loin que le noyau
      const vis = e * (1 - Math.min(1, Math.max(0, (behind + 0.1) / 0.45)));
      ov.project(camera);
      const x = (ov.x + 1) * 0.5 * vw, y = (1 - ov.y) * 0.5 * vh;
      const sc = (wideView ? 1 : 0.82) * (0.78 + 0.22 * e) * Math.min(1.12, Math.max(0.8, oc.z / cz));
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      el.style.opacity = vis.toFixed(3);
      el.style.zIndex = String(Math.round(100 - behind * 10));
      el.style.pointerEvents = vis > 0.5 ? "auto" : "none";
      el.tabIndex = vis > 0.5 ? 0 : -1;
    });
  }
  const AX = new Vector3(1, 0, 0.25).normalize();
  const ATOM_C = new Vector3(0, A.y, 0);
  const onScroll = () => {
    if (!running) frame(performance.now(), true);
  };
  if (orbit) addEventListener("scroll", onScroll, { passive: true });

  // ── Interaction discrète : faire tourner l'atome à la souris, cliquer le noyau pour émettre un photon ──
  const spin = { yaw: 0, vy: 0, tilt: 0 };
  const drag = { on: false, x: 0, y: 0, sx: 0, sy: 0, lastT: 0 };
  const pulse = { k: 1 };
  const photonMat = track(mat(P.accent, 40, 0, 0, P.violet));
  const photon = (() => {
    const p: number[] = [], s: number[] = [], m: number[] = [];
    for (let i = 0; i < 3200 * q; i++) {
      const ph = rand() * 6.2832, r = 1 + gauss() * (i % 4 ? 0.012 : 0.05);
      p.push(Math.cos(ph) * r, Math.sin(ph) * r, gauss() * 0.01);
      s.push(0.4 + rand() * 0.6);
      m.push(rand());
    }
    const o = new Points(pointsGeometry(p, s, m), photonMat);
    o.position.copy(ATOM_C);
    o.visible = false;
    scene.add(o);
    return o;
  })();
  const hc = new Vector3();
  const overAtom = (e: PointerEvent, rf = 0.3) => {
    const r = canvas.getBoundingClientRect();
    hc.copy(ATOM_C).project(camera);
    const cx = r.left + (hc.x + 1) * 0.5 * r.width, cy = r.top + (1 - hc.y) * 0.5 * r.height;
    return Math.hypot(e.clientX - cx, e.clientY - cy) < r.height * rf;
  };
  const interactive = (e: PointerEvent) => e.pointerType === "mouse" && !(e.target as Element | null)?.closest?.("a,button,input,select,textarea,header");
  const onDown = (e: PointerEvent) => {
    if (!interactive(e) || !overAtom(e)) return;
    drag.on = true;
    drag.x = drag.sx = e.clientX;
    drag.y = drag.sy = e.clientY;
    drag.lastT = performance.now();
    spin.vy = 0;
    document.body.style.cursor = "grabbing";
    e.preventDefault();
  };
  const onDragMove = (e: PointerEvent) => {
    if (drag.on) {
      const now = performance.now(), dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      spin.yaw += dx * 0.006;
      spin.tilt = Math.max(-0.6, Math.min(0.6, spin.tilt + dy * 0.004));
      spin.vy = (dx * 0.006) / Math.max(0.008, (now - drag.lastT) / 1000);
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.lastT = now;
    } else if (e.pointerType === "mouse") {
      document.body.style.cursor = interactive(e) && overAtom(e) ? "grab" : "";
    }
  };
  const onUp = (e: PointerEvent) => {
    if (!drag.on) return;
    drag.on = false;
    document.body.style.cursor = overAtom(e) ? "grab" : "";
    if (performance.now() - drag.lastT > 80) spin.vy = 0; // relâché sans mouvement : pas d'élan
    // Clic sans glisser sur le noyau : émission d'un photon.
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5 && overAtom(e, 0.09)) pulse.k = 0;
  };
  if (!reduced) {
    addEventListener("pointerdown", onDown);
    addEventListener("pointerup", onUp);
  }

  function frame(now: number, once = false) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!reduced && !once) t += dt;
    for (const m of mats) m.uniforms.uTime.value = t;
    // Apparition : fondu et léger grossissement.
    const k = reduced ? 1 : Math.min(1, (now - born) / 1800);
    const e = 1 - (1 - k) ** 3;
    canvas.style.opacity = String(e);
    atom.scale.setScalar(0.92 + 0.08 * e);
    reflection.scale.set(0.92 + 0.08 * e, -(0.92 + 0.08 * e), 0.92 + 0.08 * e);

    atom.rotation.y = t * 0.08 + spin.yaw;
    atom.rotation.x = spin.tilt;
    reflection.rotation.y = atom.rotation.y;
    reflection.rotation.x = -spin.tilt;
    ringGroups.forEach((g, i) => (g.rotation.z = reflRings[i].rotation.z = rings[i].rot[2] + t * (0.05 + i * 0.02)));
    rings.forEach((rg, i) => {
      const g = ringGroups[i];
      for (let j = 0; j < TR; j++) {
        const a = t * (0.9 - i * 0.18) + i * 2.1 - j * 0.035;
        const v = new Vector3(Math.cos(a) * rg.a, Math.sin(a) * rg.b, 0).applyEuler(g.rotation);
        ePos.setXYZ(i * TR + j, v.x, v.y, v.z);
      }
    });
    ePos.needsUpdate = true;
    // Caméra amortie, indépendante de la cadence.
    const f = reduced ? 1 : 1 - Math.exp(-dt * 2.2);
    // Rotation à la main : élan qui s'amortit, inclinaison qui revient au repos.
    if (!drag.on) {
      spin.vy *= Math.exp(-dt * 2.2);
      spin.yaw += spin.vy * dt;
      spin.tilt *= Math.exp(-dt * 1.6);
    }
    // Photon : coquille de lumière qui s'étend puis s'éteint.
    if (pulse.k < 1) {
      pulse.k = Math.min(1, pulse.k + dt / 2);
      const ek = 1 - (1 - pulse.k) ** 2;
      photon.scale.setScalar(0.4 + 4.6 * ek);
      photon.quaternion.copy(camera.quaternion); // anneau toujours face à vous
      photonMat.uniforms.uOpacity.value = (1 - pulse.k) ** 1.3 * (P.light ? 0.75 : 1);
      photon.visible = pulse.k < 1;
    }
    cam.x += (target.x - cam.x) * f;
    cam.y += (target.y - cam.y) * f;
    camera.position.set(baseX + cam.x * 0.9, 3.6 - cam.y * 0.4, dist);
    lookAt.set(baseX, 1.25, 0);
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
    placeOrbiters();
    if (!ready) {
      ready = true;
      opts.onReady?.();
    }
  }

  const loop = (now: number) => {
    frame(now);
    raf = requestAnimationFrame(loop);
  };
  const setRunning = () => {
    const should = !reduced && visible && document.visibilityState === "visible";
    if (should && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else if (!should && running) {
      running = false;
      cancelAnimationFrame(raf);
    }
  };
  const io = new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    setRunning();
  });
  io.observe(canvas);
  document.addEventListener("visibilitychange", setRunning);
  resize();
  setRunning();

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("pointermove", onMove);
    removeEventListener("scroll", onScroll);
    removeEventListener("pointerdown", onDown);
    removeEventListener("pointerup", onUp);
    document.body.style.cursor = "";
    orbit?.els.forEach((el) => {
      el.style.transform = el.style.opacity = el.style.zIndex = el.style.pointerEvents = "";
      el.removeAttribute("tabindex");
    });
    document.removeEventListener("visibilitychange", setRunning);
    scene.traverse((o) => {
      if (o instanceof Points) o.geometry.dispose();
    });
    mats.forEach((m) => m.dispose());
    renderer.dispose();
  };
}

(window as unknown as { __mountAtom: typeof mount }).__mountAtom = mount;
