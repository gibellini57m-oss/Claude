// Scène 3D signature de Mission Control : un atome stylisé.
// Chargée à part (atom.js) pour que l'accueil s'affiche avant la 3D.
// Noyau de nucléons éclairés, trois orbites, électrons avec traînée,
// nuage de densité de probabilité d'une orbitale 2p (échantillonné depuis |ψ|²).
import {
  AdditiveBlending,
  ACESFilmicToneMapping,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  PerspectiveCamera,
  PointLight,
  Points,
  PointsMaterial,
  Scene,
  SphereGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from "three";

export interface AtomPalette {
  ink: string; // couleur des orbites et des protons
  neutron: string;
  accent: string; // électrons, nuage
  violet: string;
  light: boolean;
}

export interface AtomOptions {
  palette: AtomPalette;
  reduced: boolean;
  onReady?: () => void;
}

function mount(canvas: HTMLCanvasElement, opts: AtomOptions): () => void {
  const { palette: P, reduced } = opts;
  const mobile = matchMedia("(max-width: 760px)").matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = P.light ? 0.95 : 1.05;

  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0, 10.5);

  // Lumière : ciel froid, clé blanche, contre-jour cyan discret, appoint violet.
  scene.add(new HemisphereLight(new Color("#dfeeff"), new Color("#0b1220"), P.light ? 1.4 : 0.7));
  const key = new DirectionalLight(0xffffff, P.light ? 2.2 : 2.4);
  key.position.set(-4, 5, 6);
  scene.add(key);
  const rim = new PointLight(new Color(P.accent), P.light ? 10 : 26, 12);
  rim.position.set(3, 2, -3);
  scene.add(rim);
  const fill = new PointLight(new Color(P.violet), P.light ? 4 : 9, 10);
  fill.position.set(-3, -2.5, 2);
  scene.add(fill);

  const atom = new Group();
  scene.add(atom);

  // ── Noyau : nucléons répartis sur une spirale de Fibonacci compacte ──
  const nucleus = new Group();
  const nGeo = new SphereGeometry(0.25, 40, 28);
  const protonMat = new MeshPhysicalMaterial({ color: new Color(P.ink), roughness: 0.32, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25 });
  const neutronMat = new MeshPhysicalMaterial({ color: new Color(P.neutron), roughness: 0.45, metalness: 0.05, clearcoat: 0.4 });
  const N = 14;
  for (let i = 0; i < N; i++) {
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.39996;
    const m = new Mesh(nGeo, i % 2 ? neutronMat : protonMat);
    const rad = 0.42 + (i % 3) * 0.04;
    m.position.set(Math.cos(th) * r * rad, y * rad, Math.sin(th) * r * rad);
    nucleus.add(m);
  }
  atom.add(nucleus);

  // ── Orbites et électrons ──
  const orbitDefs = [
    { a: 2.7, b: 1.05, tilt: [0.35, 0, 0.55], speed: 0.62, phase: 0 },
    { a: 2.7, b: 1.05, tilt: [-0.4, 0.2, -0.65], speed: 0.5, phase: 2.1 },
    { a: 2.25, b: 2.25, tilt: [1.25, 0.3, 0.1], speed: 0.38, phase: 4.2 },
  ];
  const TRAIL = 46;
  const accent = new Color(P.accent);
  const orbits = orbitDefs.map((o) => {
    const g = new Group();
    g.rotation.set(o.tilt[0], o.tilt[1], o.tilt[2]);
    const pts: Vector3[] = [];
    for (let i = 0; i <= 256; i++) {
      const t = (i / 256) * Math.PI * 2;
      pts.push(new Vector3(Math.cos(t) * o.a, Math.sin(t) * o.b, 0));
    }
    const ring = new Line(new BufferGeometry().setFromPoints(pts), new LineBasicMaterial({ color: new Color(P.ink), transparent: true, opacity: P.light ? 0.28 : 0.2 }));
    g.add(ring);
    const e = new Mesh(new SphereGeometry(0.075, 20, 14), new MeshBasicMaterial({ color: accent }));
    g.add(e);
    // Traînée : couleurs RGBA par sommet, qui s'effacent vers l'arrière.
    const pos = new Float32Array(TRAIL * 3);
    const col = new Float32Array(TRAIL * 4);
    for (let i = 0; i < TRAIL; i++) {
      col.set([accent.r, accent.g, accent.b, (1 - i / TRAIL) ** 1.6 * 0.85], i * 4);
    }
    const tg = new BufferGeometry();
    tg.setAttribute("position", new BufferAttribute(pos, 3));
    tg.setAttribute("color", new BufferAttribute(col, 4));
    const trail = new Line(tg, new LineBasicMaterial({ vertexColors: true, transparent: true }));
    g.add(trail);
    atom.add(g);
    return { ...o, g, e, trail, pos };
  });

  // ── Nuage de probabilité : orbitale 2p, densité ∝ r² e^{-r} cos²θ ──
  const cloud = new Group();
  const CN = mobile ? 1600 : 2800;
  const cp = new Float32Array(CN * 3);
  let k = 0;
  while (k < CN) {
    // r ~ Gamma(5,1) (r⁴e^{-r} avec le jacobien r²), cos θ ~ |cos θ|² par rejet
    let r = 0;
    for (let j = 0; j < 5; j++) r -= Math.log(Math.random());
    const c = Math.random() * 2 - 1;
    if (Math.random() > c * c) continue;
    const s = Math.sqrt(1 - c * c), ph = Math.random() * Math.PI * 2, sc = r * 0.36;
    cp.set([s * Math.cos(ph) * sc, c * sc, s * Math.sin(ph) * sc], k * 3);
    k++;
  }
  const cg = new BufferGeometry();
  cg.setAttribute("position", new BufferAttribute(cp, 3));
  const cloudMat = new PointsMaterial({
    color: accent,
    size: mobile ? 0.03 : 0.024,
    sizeAttenuation: true,
    transparent: true,
    opacity: P.light ? 0.5 : 0.42,
    depthWrite: false,
    blending: P.light ? undefined : AdditiveBlending,
  });
  const lobe = new Points(cg, cloudMat);
  cloud.add(lobe);
  cloud.rotation.set(0.5, 0, -0.35);
  atom.add(cloud);

  // ── Interaction : la souris incline l'atome, avec amortissement ──
  const target = { x: 0, y: 0 };
  const onMove = (e: PointerEvent) => {
    target.y = (e.clientX / innerWidth - 0.5) * 0.7;
    target.x = (e.clientY / innerHeight - 0.5) * 0.4;
  };
  if (!reduced) addEventListener("pointermove", onMove, { passive: true });

  // ── Taille ──
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // Recule la caméra sur les formats étroits pour garder l'atome entier.
    camera.position.z = w / h < 1 ? 10.5 / Math.max(w / h, 0.62) : 10.5;
    camera.updateProjectionMatrix();
    if (reduced || !running) frame(performance.now(), true);
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ── Boucle : ne tourne que si l'atome est visible et l'onglet actif ──
  let running = false, visible = true, raf = 0, last = performance.now(), t = 0, ready = false;
  const hist = orbits.map(() => [] as Vector3[]);

  function frame(now: number, once = false) {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    if (!reduced && !once) t += dt;
    const tt = reduced ? 1.3 : t;
    nucleus.rotation.y = tt * 0.25;
    nucleus.rotation.x = Math.sin(tt * 0.3) * 0.2;
    orbits.forEach((o, i) => {
      const a = o.phase + tt * o.speed * Math.PI * 2 * 0.35;
      const p = new Vector3(Math.cos(a) * o.a, Math.sin(a) * o.b, 0);
      o.e.position.copy(p);
      const h = hist[i];
      if (h.length === 0 || reduced) {
        h.length = 0;
        for (let j = 0; j < TRAIL; j++) {
          const b = a - j * 0.03;
          h.push(new Vector3(Math.cos(b) * o.a, Math.sin(b) * o.b, 0));
        }
      } else {
        h.unshift(p);
        h.length = TRAIL;
      }
      h.forEach((v, j) => o.pos.set([v.x, v.y, v.z], j * 3));
      (o.trail.geometry.attributes.position as BufferAttribute).needsUpdate = true;
    });
    cloud.rotation.y = tt * 0.08;
    cloudMat.opacity = (P.light ? 0.5 : 0.42) * (0.85 + Math.sin(tt * 0.8) * 0.15);
    // Amortissement indépendant de la cadence d'images.
    const f = 1 - Math.exp(-dt * 3.2);
    atom.rotation.y += (target.y + tt * 0.06 - atom.rotation.y) * (reduced ? 1 : f);
    atom.rotation.x += (target.x - atom.rotation.x) * (reduced ? 1 : f);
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
  if (reduced) frame(performance.now(), true);
  setRunning();

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    io.disconnect();
    ro.disconnect();
    removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", setRunning);
    scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as { dispose?: () => void } | undefined;
      mat?.dispose?.();
    });
    renderer.dispose();
  };
}

(window as unknown as { __mountAtom: typeof mount }).__mountAtom = mount;
