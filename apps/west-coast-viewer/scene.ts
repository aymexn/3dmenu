import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Height in millimetres in the fully separated pose. Alternating callouts keep the
// text legible when the stack has only 250 CSS pixels of vertical space.
export const layers = [
  [277, "Brioche", "Brioche"],
  [226, "Oignons frits", "Fried onions"],
  [202, "Cornichons", "Pickles"],
  [177, "Oignons caramélisés", "Caramelised onions"],
  [126, "Double cheddar Wyke", "Double Wyke cheddar"],
  [96, "Steak Angus", "Angus beef"],
  [66, "Salade iceberg", "Iceberg lettuce"],
  [39, "Sauce West Coast", "West Coast sauce"],
  [9, "Pain noir", "Black bun"],
] as const;

export async function makeStage(
  host: HTMLElement,
  url: string,
  signal: AbortSignal,
) {
  const gltf = await new GLTFLoader().loadAsync(url);
  const root = gltf.scene;
  const pieces: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) pieces.push(obj);
  });
  const reset = pieces.map((m) => ({
    m,
    y: m.position.y,
    lift: Number(m.userData.lift),
  }));
  const release = () => {
    const textures = new Set<T.Texture>();
    for (const m of pieces) {
      m.geometry.dispose();
      for (const value of Object.values(m.material))
        if (value instanceof T.Texture) textures.add(value);
      m.material.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
      if (tex.source.data instanceof ImageBitmap) tex.source.data.close();
    }
  };
  if (signal.aborted) {
    release();
    return;
  }
  signal.addEventListener("abort", release, { once: true });
  if (reset.some(({ lift }) => !Number.isFinite(lift)))
    throw Error("Missing layer heights");
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(18, 1, 0.01, 2);
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);
  scene.add(root);
  scene.add(new T.HemisphereLight(0xfffaf4, 0xffeee6, 1.58));
  // A large soft key, cool bounce, and a high rear rim. The model turns, lights stay fixed.
  const light = (
    x: number,
    y: number,
    z: number,
    color: number,
    intensity: number,
  ) => {
    const l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  };
  light(-0.72, 1, 0.35, 0xfff6e8, 3.35);
  light(1, 0.15, 0.4, 0xe4efff, 0.56);
  light(0.52, 1, -1.2, 0xffedde, 0.32);
  light(0, 0.15, 1, 0xffffff, 0.52);
  const flag = host.querySelector<HTMLElement>("[data-flag]")!;
  const labels = host.querySelectorAll<HTMLElement>("[data-label]");
  const shade = host.querySelector<HTMLElement>("[data-shade]")!;
  const point = new T.Vector3();
  let w = 1,
    h = 1,
    yaw = 0,
    pitch = 0,
    phase = 0,
    target = 0,
    frame = 0,
    last = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const project = (x: number, y: number, z: number) =>
    point.set(x, y, z).applyMatrix4(root.matrixWorld).project(camera);
  const px = (v: number) => v.toFixed(2) + "px";
  function render() {
    const t = phase * phase * (3 - 2 * phase);
    for (const { m, y, lift } of reset) m.position.y = y + lift * t;
    root.rotation.y = -yaw;
    const tilt = T.MathUtils.degToRad(3 + pitch * (1 - 0.9 * t));
    const centre = 0.065 + 0.098 * t;
    const span = T.MathUtils.lerp(
      Math.max(0.156 + 0.00032 * Math.abs(pitch), (0.17 * h) / w),
      Math.max(0.367, (0.34 * h) / w),
      t,
    );
    const reach = 0.45 + t * 1.25;
    camera.position.set(
      0,
      centre + reach * Math.sin(tilt),
      reach * Math.cos(tilt),
    );
    camera.lookAt(0, centre, 0);
    camera.aspect = w / h;
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(span / (2 * reach)));
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    root.updateMatrixWorld();
    const marker = project(-0.009, 0.122 + t * 0.196, -0.004);
    flag.style.left = px((w * (1 + marker.x)) / 2);
    flag.style.top = px((h * (1 - marker.y)) / 2);
    flag.style.width = px(Math.max(52, (h * 0.036) / span));
    flag.style.height = px(Math.max(46, (h * 0.025) / span));
    shade.style.top = px((h * (1 - project(0, 0, 0).y)) / 2);
    shade.style.width = px((0.142 * h) / span);
    shade.style.height = px((0.02 * h) / span);
    labels.forEach((el, i) => {
      const y = layers[i]![0] / 1000;
      el.style.top = px((h * (1 - project(0, y, 0).y)) / 2);
      el.style.setProperty(
        "--inset",
        px(Math.max(5, w / 2 - (0.051 * h) / span - 212)),
      );
      el.style.opacity = String(Math.max(0, (t - 0.82) / 0.18));
      el.style.width = px(Math.min(212, w / 2 - (0.051 * h) / span - 5));
    });
    host.dataset.phase = String(phase);
    host.dataset.orbit = String(yaw);
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(() => {
    w = Math.max(host.clientWidth, 1);
    h = Math.max(host.clientHeight, 1);
    renderer.setSize(w, h, false);
    render();
  });
  resize.observe(host);
  function tick(now: number) {
    const step = Math.min(80, now - last) / 810;
    last = now;
    phase = reduce.matches
      ? target
      : target === 1
        ? Math.min(1, phase + step)
        : Math.max(0, phase - step);
    render();
    frame = phase === target ? 0 : requestAnimationFrame(tick);
  }
  signal.addEventListener(
    "abort",
    () => {
      resize.disconnect();
      cancelAnimationFrame(frame);
      renderer.domElement.remove();
      renderer.dispose();
    },
    { once: true },
  );
  return {
    setOpen(open: boolean) {
      target = open ? 1 : 0;
      if (frame || phase === target) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    rotate(dx: number, dy: number) {
      yaw -= (dx * 5.2) / w;
      pitch = T.MathUtils.clamp(pitch + (dy * 55) / h, -19, 32);
      render();
    },
  };
}
