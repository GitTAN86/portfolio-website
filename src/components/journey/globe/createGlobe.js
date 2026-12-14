import {
  AdditiveBlending,
  BackSide,
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  Raycaster,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import gsap from "gsap";
import { arcPoints, latLngToVector } from "@/lib/journey/geo";

// The globe behind the journey. Plain three.js, no framework: it owns one
// canvas and is driven from React through the handle it returns.

const RADIUS = 1;
const LAND_MASK = "/journey/land-mask.png";
const COLORS = {
  ocean: new Color("#07102a"),
  rim: new Color("#3d6fd6"),
  land: new Color("#7cb2ff"),
  atmosphere: new Color("#4f8dff"),
  pin: "#ffcc66",
  route: new Color("#7cb2ff"),
  arc: new Color("#ffcc66"),
};
const DEG = Math.PI / 180;
const FLY_SECONDS = 1.6;
const PARALLAX = 4 * DEG;

const dotsVertex = /* glsl */ `
  uniform float uSize;
  varying float vFacing;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize / -mv.z;
    vec3 n = normalize(normalMatrix * position);
    vFacing = dot(n, normalize(-mv.xyz));
  }
`;
const dotsFragment = /* glsl */ `
  uniform vec3 uColor;
  varying float vFacing;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    if (d > 0.5) discard;
    float edge = smoothstep(0.5, 0.2, d);
    float light = smoothstep(0.0, 0.6, vFacing);
    gl_FragColor = vec4(uColor * (0.45 + 0.75 * light), edge * (0.25 + 0.75 * light));
  }
`;
const oceanVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const oceanFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float rim = pow(1.0 - max(dot(vNormal, vView), 0.0), 3.0);
    gl_FragColor = vec4(uColor + uRim * rim * 0.9, 1.0);
  }
`;
const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    // Back faces: strongest just outside the globe's edge, fading outwards.
    float facing = clamp(-dot(vNormal, vView) / 0.55, 0.0, 1.0);
    gl_FragColor = vec4(uColor, 1.0) * pow(facing, 2.5) * 0.9;
  }
`;

const glowTexture = (color) => {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, "#ffffff");
  gradient.addColorStop(0.2, color);
  gradient.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const textTexture = (text, color) => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.font = "700 38px 'Space Grotesk', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // A dark outline keeps the word readable over the bright dots.
  ctx.lineJoin = "round";
  ctx.lineWidth = 7;
  ctx.strokeStyle = "rgba(5, 8, 20, 0.85)";
  ctx.strokeText(text, 128, 34);
  ctx.shadowColor = color;
  ctx.shadowBlur = 14;
  ctx.fillStyle = color;
  ctx.fillText(text, 128, 34);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
};

const toVector3 = ({ x, y, z }) => new Vector3(x, y, z);
const hasCoords = (place) => typeof place?.lat === "number" && typeof place?.lng === "number";

// Evenly spread points over the sphere (Fibonacci lattice).
const fibonacciSphere = (count) => {
  const points = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < count; i += 1) {
    const y = 1 - (i / (count - 1)) * 2;
    const ring = Math.sqrt(1 - y * y);
    const theta = golden * i;
    points.push([Math.cos(theta) * ring, y, Math.sin(theta) * ring]);
  }
  return points;
};

const loadLandMask = () =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = "async";
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 1024;
      canvas.height = 512;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      resolve(ctx.getImageData(0, 0, canvas.width, canvas.height));
    };
    image.onerror = reject;
    image.src = LAND_MASK;
  });

// Pin and spark textures are shared, so maps are only freed at the end.
const disposeObject = (object, { maps = false } = {}) => {
  object.traverse((child) => {
    child.geometry?.dispose();
    const materials = Array.isArray(child.material) ? child.material : [child.material];
    materials.filter(Boolean).forEach((material) => {
      if (maps) material.map?.dispose();
      material.dispose();
    });
  });
};

export function createGlobe(canvas, { stops, greetings = [], onPinClick, onContextLost }) {
  const isPhone = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
  const renderer = new WebGLRenderer({ canvas, antialias: !isPhone, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isPhone ? 1.25 : 1.5));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(38, 1, 0.1, 100);
  const world = new Group();
  scene.add(world);

  // Ocean sphere: hides the dots on the far side and lights the rim.
  const ocean = new Mesh(
    new SphereGeometry(RADIUS * 0.995, 64, 48),
    new ShaderMaterial({
      vertexShader: oceanVertex,
      fragmentShader: oceanFragment,
      uniforms: { uColor: { value: COLORS.ocean }, uRim: { value: COLORS.rim } },
    })
  );
  world.add(ocean);

  const atmosphere = new Mesh(
    new SphereGeometry(RADIUS * 1.18, 64, 48),
    new ShaderMaterial({
      vertexShader: oceanVertex,
      fragmentShader: atmosphereFragment,
      uniforms: { uColor: { value: COLORS.atmosphere } },
      side: BackSide,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
  );
  scene.add(atmosphere);

  const dotMaterial = new ShaderMaterial({
    vertexShader: dotsVertex,
    fragmentShader: dotsFragment,
    uniforms: { uColor: { value: COLORS.land }, uSize: { value: 0 } },
    transparent: true,
    depthWrite: false,
  });
  let disposed = false;
  loadLandMask()
    .then((mask) => {
      if (disposed) return;
      const positions = [];
      for (const [x, y, z] of fibonacciSphere(isPhone ? 32000 : 64000)) {
        const lat = Math.asin(y) / DEG;
        const lng = Math.atan2(x, z) / DEG;
        const px = Math.min(mask.width - 1, Math.floor(((lng + 180) / 360) * mask.width));
        const py = Math.min(mask.height - 1, Math.floor(((90 - lat) / 180) * mask.height));
        if (mask.data[(py * mask.width + px) * 4] > 127) positions.push(x * RADIUS, y * RADIUS, z * RADIUS);
      }
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
      world.add(new Points(geometry, dotMaterial));
    })
    .catch(() => {
      // No land dots: the glowing sphere and pins still tell the story.
    });

  // ── Story layers, rebuilt when the stops change ──────────────────────
  const pinTexture = glowTexture(COLORS.pin);
  const sparkTexture = glowTexture("#ffffff");
  let currentStops = stops;
  let activeIndex = 0;
  let pins = [];
  const storyLayer = new Group();
  const arcLayer = new Group();
  const greetingLayer = new Group();
  world.add(storyLayer, arcLayer, greetingLayer);
  let travellers = [];

  const buildPins = () => {
    disposeObject(storyLayer);
    storyLayer.clear();
    pins = [];
    // Several chapters share Kuala Lumpur: one pin per place.
    const byPlace = new Map();
    currentStops.forEach((stop, index) => {
      if (!hasCoords(stop)) return;
      const key = `${stop.lat.toFixed(2)},${stop.lng.toFixed(2)}`;
      if (!byPlace.has(key)) byPlace.set(key, { stop, indexes: [] });
      byPlace.get(key).indexes.push(index);
    });
    for (const { stop, indexes } of byPlace.values()) {
      const position = toVector3(latLngToVector(stop.lat, stop.lng, RADIUS * 1.01));
      const sprite = new Sprite(new SpriteMaterial({ map: pinTexture, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      sprite.position.copy(position);
      sprite.scale.setScalar(0.07);
      sprite.userData.indexes = indexes;
      const ring = new Mesh(
        new RingGeometry(0.02, 0.026, 40),
        new MeshBasicMaterial({ color: COLORS.pin, transparent: true, opacity: 0.8, depthWrite: false })
      );
      ring.position.copy(position);
      ring.lookAt(position.clone().multiplyScalar(2));
      storyLayer.add(sprite, ring);
      pins.push({ sprite, ring, indexes });
    }
    // The whole route, faintly, in story order.
    const placed = currentStops.filter(hasCoords);
    for (let i = 1; i < placed.length; i += 1) {
      const from = placed[i - 1];
      const to = placed[i];
      if (from.lat === to.lat && from.lng === to.lng) continue;
      const geometry = new BufferGeometry().setFromPoints(arcPoints(from, to, RADIUS * 1.005).map(toVector3));
      storyLayer.add(new Line(geometry, new LineBasicMaterial({ color: COLORS.route, transparent: true, opacity: 0.25 })));
    }
  };

  const buildArcs = () => {
    gsap.killTweensOf(arcLayer.children.map((line) => line.userData.draw).filter(Boolean));
    disposeObject(arcLayer);
    arcLayer.clear();
    travellers = [];
    const stop = currentStops[activeIndex];
    if (!hasCoords(stop)) return;
    const inbound = stop.kind === "move" || stop.kind === "next";
    stop.arcsTo.forEach((target, i) => {
      const [from, to] = inbound ? [target, stop] : [stop, target];
      const points = arcPoints(from, to, RADIUS * 1.005).map(toVector3);
      const geometry = new BufferGeometry().setFromPoints(points);
      const line = new Line(geometry, new LineBasicMaterial({ color: COLORS.arc, transparent: true, opacity: 0.85, blending: AdditiveBlending }));
      const draw = { count: 0 };
      line.userData.draw = draw;
      geometry.setDrawRange(0, 0);
      arcLayer.add(line);
      gsap.to(draw, {
        count: points.length,
        duration: 1.2,
        delay: 0.5 + i * 0.12,
        ease: "power2.out",
        onUpdate: () => geometry.setDrawRange(0, Math.round(draw.count)),
      });
      const spark = new Sprite(new SpriteMaterial({ map: sparkTexture, transparent: true, depthWrite: false, blending: AdditiveBlending }));
      spark.scale.setScalar(0.045);
      spark.visible = false;
      arcLayer.add(spark);
      travellers.push({ spark, points, offset: i * 0.37 });
    });
  };

  // "Hello" in many languages rising from Iran on the intro.
  const greetingSprites = greetings.slice(0, isPhone ? 14 : 24).map((greeting, i) => {
    const sprite = new Sprite(
      // Drawn in front of the globe: the words all sit on the side facing the
      // visitor, and near the rim the sphere would otherwise cut them in half.
      new SpriteMaterial({
        map: textTexture(greeting.text, greeting.color || "#ffffff"),
        transparent: true,
        depthWrite: false,
        depthTest: false,
        opacity: 0,
      })
    );
    sprite.renderOrder = 10;
    sprite.scale.set(0.42, 0.105, 1);
    sprite.userData = { phase: i / 24, angle: i * 2.39996 };
    greetingLayer.add(sprite);
    return sprite;
  });
  const iran = toVector3(latLngToVector(32.4, 53.7, 1)).normalize();
  const tangentA = new Vector3().crossVectors(iran, new Vector3(0, 1, 0)).normalize();
  const tangentB = new Vector3().crossVectors(iran, tangentA).normalize();
  const greetingState = { strength: 0 };

  // ── Camera ────────────────────────────────────────────────────────────
  const view = { lat: 25, lng: 60, distance: 4.2 };
  // Screen offset, tweened on its own so a flight and the card opening
  // don't fight over it.
  const shift = { x: 0, y: 0 };
  let layout = { cardOpen: false };
  const size = { width: 1, height: 1 };

  const distanceFor = (stop) => {
    const aspectBoost = size.width / size.height < 1 ? 1.45 : 1;
    const base = !stop || stop.kind === "intro" ? 4.7 : stop.arcsTo.length > 3 ? 4.3 : 3.4;
    return base * aspectBoost;
  };

  // Where the globe sits on screen. On the start screen it sits beside the
  // passport (inline-end on wide screens, above it on phones); on chapters
  // it sits beside the text.
  const shiftFor = () => {
    const rtl = document.documentElement.dir === "rtl" ? -1 : 1;
    const intro = !currentStops[activeIndex] || currentStops[activeIndex].kind === "intro";
    // (Measured: a positive y offset moves the globe up the screen.)
    if (intro) return size.width < 768 ? { x: 0, y: 0.22 } : { x: -0.17 * rtl, y: 0 };
    if (size.width < 768) return { x: 0, y: 0.2 };
    // Panels sit on the inline-start side, the card on the inline-end side.
    return { x: (layout.cardOpen ? 0.24 : -0.18) * rtl, y: 0 };
  };

  const moveShift = (instant) => {
    gsap.killTweensOf(shift);
    if (instant) Object.assign(shift, shiftFor());
    else gsap.to(shift, { ...shiftFor(), duration: FLY_SECONDS * 0.8, ease: "power2.inOut" });
  };

  const applyCamera = () => {
    const position = latLngToVector(view.lat, view.lng, view.distance);
    camera.position.set(position.x, position.y, position.z);
    camera.up.set(0, 1, 0);
    camera.lookAt(0, 0, 0);
    camera.setViewOffset(
      size.width,
      size.height,
      shift.x * size.width,
      shift.y * size.height,
      size.width,
      size.height
    );
  };

  const flyTo = (index, { instant = false } = {}) => {
    activeIndex = Math.max(0, Math.min(currentStops.length - 1, index));
    const stop = currentStops[activeIndex];
    buildArcs();
    pins.forEach((pin) => {
      pin.active = pin.indexes.includes(activeIndex);
    });
    gsap.to(greetingState, { strength: stop?.kind === "intro" ? 1 : 0, duration: 1 });

    moveShift(instant);
    const target = { distance: distanceFor(stop) };
    if (hasCoords(stop)) {
      // Look a little south of the place so it sits above the middle.
      target.lat = Math.max(-60, Math.min(60, stop.lat - 6));
      target.lng = view.lng + ((((stop.lng - view.lng) % 360) + 540) % 360) - 180;
    }
    gsap.killTweensOf(view);
    if (instant) Object.assign(view, target);
    else gsap.to(view, { ...target, duration: FLY_SECONDS, ease: "power2.inOut" });
  };

  const setLayout = (next) => {
    layout = { ...layout, ...next };
    moveShift(false);
  };

  const resize = () => {
    const width = canvas.clientWidth || canvas.parentElement?.clientWidth || 1;
    const height = canvas.clientHeight || canvas.parentElement?.clientHeight || 1;
    size.width = width;
    size.height = height;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    dotMaterial.uniforms.uSize.value = (isPhone ? 5 : 6) * renderer.getPixelRatio() * (height / 800);
    Object.assign(shift, shiftFor());
    view.distance = distanceFor(currentStops[activeIndex]);
  };

  // Where the globe is drawn (centre and radius in canvas pixels), written
  // to the canvas for layout checks and tests: data-disc="x,y,r".
  let frameCount = 0;
  const discCentre = new Vector3();
  const discEdge = new Vector3();
  const reportDisc = () => {
    discCentre.set(0, 0, 0).project(camera);
    discEdge.setFromMatrixColumn(camera.matrixWorld, 0).normalize().project(camera);
    const x = ((discCentre.x + 1) / 2) * size.width;
    const y = ((1 - discCentre.y) / 2) * size.height;
    const r = Math.hypot(((discEdge.x + 1) / 2) * size.width - x, ((1 - discEdge.y) / 2) * size.height - y);
    canvas.dataset.disc = `${Math.round(x)},${Math.round(y)},${Math.round(r)}`;
    // How far the visible greetings spread (share of the globe's width) and
    // how bright the brightest is, and how far the furthest is from the
    // centre in globe radii: data-greetings="span,opacity,furthest".
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    let brightest = 0;
    let furthest = 0;
    if (greetingLayer.visible) {
      for (const sprite of greetingSprites) {
        const opacity = sprite.material.opacity;
        if (opacity < 0.2) continue;
        brightest = Math.max(brightest, opacity);
        sprite.getWorldPosition(discEdge).project(camera);
        const px = ((discEdge.x + 1) / 2) * size.width;
        const py = ((1 - discEdge.y) / 2) * size.height;
        furthest = Math.max(furthest, Math.hypot(px - x, py - y) / (r || 1));
        minX = Math.min(minX, px);
        maxX = Math.max(maxX, px);
        minY = Math.min(minY, py);
        maxY = Math.max(maxY, py);
      }
    }
    const span = r > 0 && maxX > minX ? Math.max(maxX - minX, maxY - minY) / (2 * r) : 0;
    canvas.dataset.greetings = `${span.toFixed(2)},${brightest.toFixed(2)},${furthest.toFixed(2)}`;
  };

  // ── Pointer: parallax tilt, drag to turn, click a pin ─────────────────
  const pointer = new Vector2();
  const tilt = { x: 0, y: 0, targetX: 0, targetY: 0 };
  const drag = { active: false, startX: 0, startY: 0, lastX: 0, lastY: 0, x: 0, y: 0, moved: 0 };
  const raycaster = new Raycaster();
  const finePointer = !isPhone && window.matchMedia("(pointer: fine)").matches;

  const pinAt = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(pins.map((pin) => pin.sprite))[0];
    if (!hit) return null;
    // A hidden pin on the far side of the globe can't be clicked.
    const normal = hit.object.position.clone().applyMatrix4(world.matrixWorld).normalize();
    const toCamera = camera.position.clone().normalize();
    return normal.dot(toCamera) > 0.15 ? hit.object : null;
  };

  const onWindowPointerMove = (event) => {
    if (!finePointer) return;
    tilt.targetY = ((event.clientX / window.innerWidth) * 2 - 1) * PARALLAX;
    tilt.targetX = ((event.clientY / window.innerHeight) * 2 - 1) * PARALLAX * 0.6;
  };
  const onPointerDown = (event) => {
    drag.active = true;
    drag.moved = 0;
    drag.startX = drag.lastX = event.clientX;
    drag.startY = drag.lastY = event.clientY;
    canvas.setPointerCapture?.(event.pointerId);
  };
  const onPointerMove = (event) => {
    if (drag.active) {
      drag.x = Math.max(-0.8, Math.min(0.8, drag.x + (event.clientY - drag.lastY) * 0.004));
      drag.y += (event.clientX - drag.lastX) * 0.006;
      drag.moved += Math.abs(event.clientX - drag.lastX) + Math.abs(event.clientY - drag.lastY);
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
    } else if (finePointer) {
      canvas.style.cursor = pinAt(event) ? "pointer" : "grab";
    }
  };
  const onPointerUp = (event) => {
    if (!drag.active) return;
    drag.active = false;
    if (drag.moved < 6) {
      const pin = pinAt(event);
      if (pin) {
        const { indexes } = pin.userData;
        onPinClick?.(indexes.includes(activeIndex) ? activeIndex : indexes[indexes.length - 1]);
      }
    }
  };
  window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", onPointerUp);

  const onLost = (event) => {
    event.preventDefault();
    onContextLost?.();
  };
  canvas.addEventListener("webglcontextlost", onLost);

  // ── Render loop ───────────────────────────────────────────────────────
  let frame = 0;
  let running = false;
  const start = performance.now();
  const travelPoint = new Vector3();

  const render = () => {
    frame = requestAnimationFrame(render);
    const t = (performance.now() - start) / 1000;

    tilt.x += (tilt.targetX - tilt.x) * 0.05;
    tilt.y += (tilt.targetY - tilt.y) * 0.05;
    if (!drag.active) {
      drag.x *= 0.94;
      drag.y *= 0.94;
    }
    world.rotation.x = tilt.x + drag.x;
    world.rotation.y = tilt.y + drag.y + Math.sin(t * 0.08) * 0.04;
    atmosphere.rotation.copy(world.rotation);

    for (const pin of pins) {
      const pulse = (t * 0.8 + pin.indexes[0] * 0.13) % 1;
      const scale = pin.active ? 1 + pulse * 2.6 : 1 + pulse * 1.2;
      pin.ring.scale.setScalar(scale);
      pin.ring.material.opacity = (1 - pulse) * (pin.active ? 0.9 : 0.35);
      pin.sprite.scale.setScalar(pin.active ? 0.11 : 0.06);
    }

    for (const { spark, points, offset } of travellers) {
      const progress = (t * 0.35 + offset) % 1;
      const position = progress * (points.length - 1);
      const i = Math.floor(position);
      travelPoint.lerpVectors(points[i], points[Math.min(points.length - 1, i + 1)], position - i);
      spark.position.copy(travelPoint);
      spark.visible = true;
    }

    greetingSprites.forEach((sprite) => {
      const { phase, angle } = sprite.userData;
      const cycle = (t * 0.12 + phase) % 1;
      // Spreading out from Iran across the globe's surface, rising only a
      // little as they fade, so they stay on the globe and never drift off
      // into space.
      const spread = 0.08 + cycle * 1.3;
      sprite.position
        .copy(iran)
        .addScaledVector(tangentA, Math.cos(angle) * spread)
        .addScaledVector(tangentB, Math.sin(angle) * spread)
        .normalize()
        .multiplyScalar(1.015 + cycle * 0.03);
      sprite.material.opacity = greetingState.strength * Math.min(1, Math.sin(cycle * Math.PI) * 1.4);
    });
    greetingLayer.visible = greetingState.strength > 0.01;

    applyCamera();
    renderer.render(scene, camera);
    if (++frameCount % 15 === 0) reportDisc();
  };

  const resume = () => {
    if (running || disposed) return;
    running = true;
    frame = requestAnimationFrame(render);
  };
  const pause = () => {
    running = false;
    cancelAnimationFrame(frame);
  };

  const setStops = (nextStops) => {
    currentStops = nextStops;
    buildPins();
    flyTo(Math.min(activeIndex, currentStops.length - 1), { instant: true });
  };

  const dispose = () => {
    disposed = true;
    pause();
    gsap.killTweensOf([view, shift, greetingState]);
    window.removeEventListener("pointermove", onWindowPointerMove);
    canvas.removeEventListener("pointerdown", onPointerDown);
    canvas.removeEventListener("pointermove", onPointerMove);
    canvas.removeEventListener("pointerup", onPointerUp);
    canvas.removeEventListener("pointercancel", onPointerUp);
    canvas.removeEventListener("webglcontextlost", onLost);
    gsap.killTweensOf(arcLayer.children.map((line) => line.userData.draw).filter(Boolean));
    disposeObject(scene, { maps: true });
    pinTexture.dispose();
    sparkTexture.dispose();
    renderer.dispose();
  };

  buildPins();
  resize();
  flyTo(0, { instant: true });
  resume();

  return { flyTo, setStops, setLayout, resize, pause, resume, dispose };
}
