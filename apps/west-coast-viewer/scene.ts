import { stageReveal } from "./reveal";
import * as T from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// Height in millimetres in the fully separated pose. Alternating callouts keep the
// text legible when the stack has only 250 CSS pixels of vertical space.
export const layers = [
  [308, "Brioche", "Brioche"],
  [261, "Oignons frits", "Fried onions"],
  [230, "Cornichons", "Pickles"],
  [197, "Oignons caramélisés", "Caramelised onions"],
  [155, "Double cheddar Wyke", "Double Wyke cheddar"],
  [111, "Steak Angus", "Angus beef"],
  [79, "Salade iceberg", "Iceberg lettuce"],
  [46, "Sauce West Coast", "West Coast sauce"],
  [16, "Pain noir", "Black bun"],
] as const;

export async function makeStage(
  host: HTMLElement,
  url: string,
  signal: AbortSignal,
) {
  const gltf = await new GLTFLoader()
    .setMeshoptDecoder(MeshoptDecoder)
    .loadAsync(url);
  const root = gltf.scene;
  const pieces: T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>[] = [];
  root.traverse((obj) => {
    if (obj instanceof T.Mesh) pieces.push(obj);
  });
  // Sample an absolute time in the authored clip. Pin, flag and food
  // therefore retrace exactly the same path even after repeated reversals.
  const clip = gltf.animations[0];
  const paper = pieces.find((m) => m.userData.layer === 14);
  const marker = new T.Vector3(-0.009, 0.122, -0.004);
  root.updateMatrixWorld(true);
  paper?.worldToLocal(marker);
  const mixer = new T.AnimationMixer(root);
  const menu = host.closest("main");
  const release = () => {
    mixer.stopAllAction();
    mixer.uncacheRoot(root);
    menu?.style.removeProperty("--tray");
    menu?.style.removeProperty("--tray-alpha");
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
  if (!clip?.duration) {
    release();
    throw Error("Missing West Coast reveal");
  }
  const duration = clip.duration;
  const action = mixer.clipAction(clip).setLoop(T.LoopOnce, 1).play();
  action.clampWhenFinished = true;
  action.paused = true;
  const reveal = stageReveal(pieces);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(18, 1, 0.01, 4);
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.prepend(renderer.domElement);
  scene.add(root);
  // Two studio panels and a narrow kicker supply continuous highlights when
  // turning the food. Generate this small HDR environment locally, once per view.
  const env = new Float32Array(256 * 128 * 4);
  for (let y = 0; y < 128; y++)
    for (let x = 0; x < 256; x++) {
      const u = (x + 0.5) / 256,
        v = (y + 0.5) / 128;
      const panel = (a: number, b: number, w: number, h: number) =>
        Math.exp(-(((u - a) / w) ** 6 + ((v - b) / h) ** 6));
      const key = panel(0.827, 0.74, 0.071, 0.049) * 10.4;
      const edge = panel(0.485, 0.635, 0.019, 0.14) * 6.8;
      const strip = panel(0.694, 0.53, 0.075, 0.014) * 3.1;
      const k = 4 * (256 * y + x);
      env[k] = key + 0.9 * edge + strip;
      env[k + 1] = 0.981 * key + 0.95 * edge + strip;
      env[k + 2] = 0.933 * key + edge + strip;
      env[k + 3] = 1;
    }
  const panels = new T.DataTexture(env, 256, 128, T.RGBAFormat, T.FloatType);
  panels.mapping = T.EquirectangularReflectionMapping;
  panels.needsUpdate = true;
  scene.environment = panels;
  scene.environmentIntensity = 0.62;
  signal.addEventListener("abort", () => panels.dispose(), { once: true });
  scene.add(new T.HemisphereLight(0xfffcf7, 0xffeee6, 1.13));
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
    return l;
  };
  light(-0.72, 1, 0.35, 0xfff6ec, 2.64);
  light(1, 0.15, 0.4, 0xe4efff, 0.41);
  light(0.52, 1, -1.2, 0xffedde, 0.32);
  light(0, 0.15, 1, 0xffffff, 0.44);
  const gloss = light(-0.22, 0.45, 0.96, 0xfff8ea, 0);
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
    const pull = T.MathUtils.smoothstep(phase, 0, 0.175);
    // Track the top of the moving pin. Leave clearance at every frame,
    // including the short interval when only the pick has moved.
    const t = T.MathUtils.smoothstep(phase, 0.154, 0.883);
    action.time = phase * duration;
    mixer.update(0);
    root.rotation.y = -yaw;
    const tilt = T.MathUtils.degToRad(3 - 1.65 * t + pitch * (1 - 0.96 * t));
    const centre = 0.065 + 0.117 * t + 0.012 * pull;
    const span = Math.max(
      0.156 + 0.024 * pull + 0.234 * t + 0.00049 * Math.abs(pitch) * (1 - t),
      ((0.17 + 0.035 * t) * h) / w,
    );
    const reach = 0.45 + t * 1.85;
    // Keep room for two columns of leaders, even on a tall phone.
    const breadth = Math.min(1.63, (0.486 * w * span) / (0.109 * h));
    const unfold = T.MathUtils.smoothstep(phase, 0.43, 1);
    reveal(unfold, breadth);
    scene.environmentIntensity = 0.62 + 0.32 * unfold;
    gloss.intensity = 0.32 * unfold;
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
    if (paper) {
      point.copy(marker).applyMatrix4(paper.matrixWorld).project(camera);
      flag.style.left = px((w * (1 + point.x)) / 2);
      flag.style.top = px((h * (1 - point.y)) / 2);
    }
    flag.style.width = px(Math.max(52, (h * 0.036) / span));
    flag.style.height = px(Math.max(46, (h * 0.025) / span));
    shade.style.top = px((h * (1 - project(0, 0, 0).y)) / 2);
    const unit = h / span;
    const radius = 0.0545 * breadth * unit;
    shade.style.width = px(0.142 * unit * T.MathUtils.lerp(1, breadth, unfold));
    shade.style.height = px((0.02 * h) / span);
    labels.forEach((el, i) => {
      const y = layers[i]![0] / 1000;
      el.style.top = px((h * (1 - project(0, y, 0).y)) / 2);
      const edge =
        radius *
        ([0.99, 0.99, 0.83, 0.95, 0.88, 0.95, 0.94, 0.95, 0.96][i] ?? 1);
      const inset = Math.max(w * 0.016, w / 2 - edge - 199);
      el.style.setProperty("--inset", px(inset));
      el.style.width = px(Math.max(0, w / 2 - edge - inset - 3));
      el.style.opacity = String(
        T.MathUtils.smoothstep(phase, 0.84 + i * 0.006, 1),
      );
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
    const step = Math.min(100, Math.max(0, now - last)) / (duration * 1000);
    last = now;
    phase = reduce.matches
      ? target
      : target === 1
        ? Math.min(1, phase + step)
        : Math.max(0, phase - step);
    // Couple the tray and camera to one reversible clock, including when
    // reduced motion is enabled or a close starts before the first lift.
    const tray = 1 - T.MathUtils.smoothstep(phase, 0.082, 0.68);
    menu?.style.setProperty("--tray", tray.toFixed(5) + "fr");
    menu?.style.setProperty(
      "--tray-alpha",
      String(T.MathUtils.smoothstep(tray, 0.08, 0.78)),
    );
    // ResizeObserver handles a size change before the browser paints.
    if (w === host.clientWidth && h === host.clientHeight) render();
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
