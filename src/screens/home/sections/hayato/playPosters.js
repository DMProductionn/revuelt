import { PerspectiveCamera, TextureLoader, WebGLRenderer, WebGLRenderTarget } from "three";
import {
  createLayers, createLens, createMotion, createPosters, createWake,
  depthRange, emptyTexture, lensSize,
} from "./posterScene";
import { cameraDistance } from "./posterMath";
import { posters as pictures } from "../posters";

const paper = [245 / 255, 245 / 255, 247 / 255];

export async function playPosters(root, signal) {
  const canvas = root.querySelector("canvas");
  const context = canvas.getContext("webgl2", { alpha: false, powerPreference: "high-performance" });
  if (!context || !context.getExtension("EXT_color_buffer_float")) {
    root.toggleAttribute("data-static", true);
    return;
  }

  const loader = new TextureLoader();
  const textures = await Promise.all(
    pictures.map(({ name }) => loader.loadAsync(`/gallery/${name}.webp`)),
  );
  if (signal.aborted) return;
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.setClearColor(0, 0);
  renderer.autoClear = false;
  const images = textures.map((texture) => {
    texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return { texture, aspect: texture.image.width / texture.image.height };
  });

  const motion = createMotion({
    aspects: images.map((picture) => picture.aspect),
    count: root.clientWidth < 700 ? 12 : 20,
    frame: { width: canvas.clientWidth, height: canvas.clientHeight },
  });
  const posters = createPosters(images, paper, await createLayers(images));
  const lens = createLens();
  const wake = createWake(renderer);
  const target = new WebGLRenderTarget(1, 1);
  const camera = new PerspectiveCamera(50, 1, depthRange.near, depthRange.far);
  camera.position.z = cameraDistance;

  const pointer = { x: 0, y: 0, vx: 0, vy: 0, active: false };
  let elapsed = 0;
  let previous = 0;
  let lastMove = 0;
  let frameId = 0;
  let visible = false;
  let resizePending = true;
  let viewport, lensBounds, mask, pixel;

  function resize() {
    resizePending = false;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio, matchMedia("(pointer: coarse)").matches ? 1.5 : 2);
    if (viewport?.width === width && viewport.height === height && pixel === ratio) return;
    pixel = ratio;
    renderer.setDrawingBufferSize(width, height, pixel);
    camera.fov = 2 * Math.atan(height / (2 * cameraDistance)) * 180 / Math.PI;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    target.setSize(canvas.width, canvas.height);
    viewport = { width, height, zoom: 1, shift: [0, 0] };
    lensBounds = lensSize(viewport);
    const bounds = [0, 0, canvas.width, canvas.height];
    mask = { box: bounds, frame: bounds };
    motion.resize(viewport);
  }

  function frame(now) {
    if (resizePending) resize();
    const dt = previous ? Math.min((now - previous) / 1000, 0.1) : 1 / 60;
    previous = now;
    elapsed += dt;
    if (now - lastMove > 40) {
      pointer.vx *= Math.exp(-14 * dt);
      pointer.vy *= Math.exp(-14 * dt);
    }

    const cards = motion.step(dt, pointer);
    wake?.step(dt, pointer, viewport);
    posters.update(cards, lensBounds, viewport, mask, dt);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(posters.scene, camera);

    const light = 1 - (1 - Math.min(1, elapsed / 1.1)) ** 3;
    lens.draw(renderer, target.texture, {
      width: target.width,
      height: target.height,
      R: lensBounds.R * pixel,
      a: lensBounds.a * pixel,
      appear: light,
      prism: light,
      edges: 1,
      pixel,
    }, wake?.live ? wake.texture : null, wake ? wake.nose.map((v) => v * pixel) : [0, 0]);
    if (!root.hasAttribute("data-ready")) root.dataset.ready = "true";
    frameId = requestAnimationFrame(frame);
  }

  function updatePlayback() {
    if (visible && !document.hidden) {
      if (!frameId) frameId = requestAnimationFrame(frame);
    } else {
      cancelAnimationFrame(frameId);
      frameId = 0;
      previous = 0;
      pointer.active = false;
    }
  }

  function move(event) {
    if (event.pointerType === "touch") return;
    const speed = pointer.active ? 1000 / Math.max(8, event.timeStamp - lastMove) : 0;
    pointer.vx = (event.offsetX - pointer.x) * speed;
    pointer.vy = (event.offsetY - pointer.y) * speed;
    pointer.x = event.offsetX;
    pointer.y = event.offsetY;
    pointer.active = true;
    lastMove = event.timeStamp;
  }

  const observer = new ResizeObserver(() => {
    resizePending = true;
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updatePlayback();
  });

  function dispose() {
    cancelAnimationFrame(frameId);
    observer.disconnect();
    visibility.disconnect();
    delete root.dataset.ready;
    target.dispose();
    lens.dispose();
    wake?.dispose();
    posters.dispose();
    emptyTexture.dispose();
    textures.forEach((texture) => texture.dispose());
    renderer.dispose();
  }

  if (signal.aborted) return dispose();
  signal.addEventListener("abort", dispose, { once: true });
  observer.observe(canvas);
  visibility.observe(root);
  canvas.addEventListener("pointermove", move, { signal });
  canvas.addEventListener("pointerleave", () => { pointer.active = false; }, { signal });
  document.addEventListener("visibilitychange", updatePlayback, { signal });
}
