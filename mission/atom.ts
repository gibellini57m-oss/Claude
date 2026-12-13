// Scène signature de Mission Control, en plein écran :
// un atome fait de milliers de points lumineux (noyau, couches, orbitale 2p échantillonnée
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
  onReady?: () => void;
}

const VERT = /* glsl */ `
uniform float uTime, uSize, uPR, uWobble, uWaterY, uFloor;
attribute float aScale;
attribute float aPhase;
varying float vAlpha;
void main() {
  vec3 p = position;
  p += normalize(p + 1e-4) * sin(uTime * 1.3 + aPhase) * 0.012;
  vec4 w = modelMatrix * vec4(p, 1.0);
  // Reflet : ondulation horizontale et fondu sous la surface.
  w.x += sin(w.y * 7.0 + uTime * 1.8 + w.z) * 0.05 * uWobble;
  vec4 mv = viewMatrix * w;
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * aScale * uPR / -mv.z;
  vAlpha = (0.6 + 0.4 * sin(uTime * 1.7 + aPhase * 3.0));
  if (uWobble > 0.0) vAlpha *= smoothstep(uFloor, uWaterY, w.y) * 0.7;
}`;

const WATER_VERT = /* glsl */ `
uniform float uTime, uSize, uPR;
uniform vec2 uCenter;
varying float vAlpha;
void main() {
  vec3 p = position;
  float r = length(p.xz - uCenter);
  float h = sin(r * 2.4 - uTime * 1.5) * 0.07 * exp(-r * 0.22)
          + sin(p.x * 0.8 + uTime * 0.55) * 0.035
          + sin(p.z * 1.25 - uTime * 0.7) * 0.03;
  p.y += h;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * uPR / -mv.z;
  vAlpha = clamp(0.28 + h * 5.0 + exp(-r * 0.35) * 0.5, 0.0, 1.0) * smoothstep(16.0, 3.0, length(p.xz));
}`;

const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5) discard;
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor, a * vAlpha * uOpacity);
}`;

function rand() {
  return Math.random();
}
function gauss() {
  return Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(6.2832 * rand());
}

function pointsGeometry(pts: number[], scales: number[]) {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
  g.setAttribute("aScale", new BufferAttribute(new Float32Array(scales), 1));
  g.setAttribute("aPhase", new BufferAttribute(new Float32Array(scales.map(() => rand() * 6.2832)), 1));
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
  const mat = (color: string, size: number, opacity: number, wobble = 0) =>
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
        uWobble: { value: wobble },
        uWaterY: { value: -1.45 },
        uFloor: { value: -4.2 },
      },
    });
  const mats: ShaderMaterial[] = [];
  const track = <T extends ShaderMaterial>(m: T) => (mats.push(m), m);

  // ── L'atome ──
  const atom = new Group();
  const A = { y: 1.05 };

  // Noyau : boule dense de points, plus serrée au centre.
  {
    const p: number[] = [], s: number[] = [];
    const n = 2600 * q;
    for (let i = 0; i < n; i++) {
      const r = 0.62 * Math.cbrt(rand()) * (0.75 + 0.25 * rand());
      const u = rand() * 2 - 1, th = rand() * 6.2832, k = Math.sqrt(1 - u * u);
      p.push(r * k * Math.cos(th), r * u, r * k * Math.sin(th));
      s.push(0.6 + rand() * 0.9);
    }
    atom.add(new Points(pointsGeometry(p, s), track(mat(P.ink, 34, P.light ? 0.55 : 0.85))));
  }

  // Couches électroniques : trois anneaux de poussière inclinés.
  const rings = [
    { a: 2.6, b: 1.0, rot: [0.35, 0, 0.5] },
    { a: 2.6, b: 1.0, rot: [-0.4, 0.2, -0.62] },
    { a: 2.15, b: 2.15, rot: [1.3, 0.2, 0.08] },
  ];
  const ringGroups = rings.map((rg) => {
    const p: number[] = [], s: number[] = [];
    const n = 1100 * q;
    for (let i = 0; i < n; i++) {
      const t = rand() * 6.2832;
      p.push(Math.cos(t) * rg.a + gauss() * 0.025, Math.sin(t) * rg.b + gauss() * 0.025, gauss() * 0.025);
      s.push(0.35 + rand() * 0.5);
    }
    const g = new Group();
    g.rotation.set(rg.rot[0], rg.rot[1], rg.rot[2]);
    g.add(new Points(pointsGeometry(p, s), track(mat(P.ink, 26, P.light ? 0.45 : 0.55))));
    atom.add(g);
    return g;
  });

  // Orbitale 2p : densité ∝ r² e^{-r} cos²θ, échantillonnée par rejet.
  {
    const p: number[] = [], s: number[] = [];
    const n = 6500 * q;
    while (s.length < n) {
      let r = 0;
      for (let j = 0; j < 5; j++) r -= Math.log(rand() + 1e-9);
      const c = rand() * 2 - 1;
      if (rand() > c * c) continue;
      const k = Math.sqrt(1 - c * c), ph = rand() * 6.2832, sc = r * 0.34;
      p.push(k * Math.cos(ph) * sc, c * sc, k * Math.sin(ph) * sc);
      s.push(0.3 + rand() * 0.55);
    }
    const g = new Points(pointsGeometry(p, s), track(mat(P.accent, 22, P.light ? 0.5 : 0.5)));
    g.rotation.set(0.45, 0, -0.4);
    atom.add(g);
  }

  // Électrons : un point vif + une traînée, mis à jour à chaque image.
  const TR = 34;
  const eGeo = pointsGeometry(new Array(rings.length * TR * 3).fill(0), Array.from({ length: rings.length * TR }, (_, i) => ((TR - (i % TR)) / TR) ** 1.4 * 2.2));
  const ePos = eGeo.attributes.position as BufferAttribute;
  const electrons = new Points(eGeo, track(mat(P.accent, 34, 1)));
  atom.add(electrons);

  atom.position.y = A.y;
  scene.add(atom);
  const ringIdx = ringGroups.map((g) => atom.children.indexOf(g));

  // Reflet de l'atome dans l'eau : même nuage, retourné et ondulant.
  const reflection = atom.clone(true);
  reflection.traverse((o) => {
    if (o instanceof Points) {
      const m = (o.material as ShaderMaterial).clone();
      m.uniforms.uWobble.value = 1;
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
    const nx = Math.round(170 * Math.sqrt(q)), nz = Math.round(90 * Math.sqrt(q));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = (i / (nx - 1) - 0.5) * 30, z = -14 + (j / (nz - 1)) * 18;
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
          uSize: { value: 26 },
          uPR: { value: pr },
          uOpacity: { value: P.light ? 0.6 : 0.8 },
          uColor: { value: new Color(P.water) },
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
    scene.add(new Points(pointsGeometry(p, s), track(mat(P.ink, 30, P.light ? 0.25 : 0.35))));
  }

  // ── Interaction : la souris déplace doucement la caméra ──
  const target = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    target.x = (e.clientX / innerWidth - 0.5) * 2;
    target.y = (e.clientY / innerHeight - 0.5) * 2;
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
    baseX = wide ? -2.6 : 0;
    dist = wide ? 10.5 : 10.5 / Math.max(w / h, 0.5) ** 0.75;
    camera.updateProjectionMatrix();
    if (!running) frame(performance.now(), true);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let running = false, visible = true, raf = 0, last = performance.now(), t = reduced ? 2 : 0, ready = false;
  const born = performance.now();
  const cam = { x: 0, y: 0 };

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

    atom.rotation.y = t * 0.12;
    reflection.rotation.y = atom.rotation.y;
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
    cam.x += (target.x - cam.x) * f;
    cam.y += (target.y - cam.y) * f;
    camera.position.set(baseX + cam.x * 0.7, 1.3 - cam.y * 0.35, dist);
    lookAt.set(baseX, 0.55, 0);
    camera.lookAt(lookAt);
    renderer.render(scene, camera);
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
    document.removeEventListener("visibilitychange", setRunning);
    scene.traverse((o) => {
      if (o instanceof Points) o.geometry.dispose();
    });
    mats.forEach((m) => m.dispose());
    renderer.dispose();
  };
}

(window as unknown as { __mountAtom: typeof mount }).__mountAtom = mount;
