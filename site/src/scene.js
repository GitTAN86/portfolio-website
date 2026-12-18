import {
  WebGLRenderer, PerspectiveCamera, Scene, Mesh, SphereGeometry, BufferGeometry, InstancedBufferGeometry, BufferAttribute, InstancedBufferAttribute,
  ShaderMaterial, DataTexture, RGBAFormat, FloatType, NearestFilter, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ClampToEdgeWrapping,
  SRGBColorSpace, NoColorSpace, Texture, Vector2, Vector3, Vector4, Color, BackSide, DoubleSide, LessEqualDepth,
} from 'three';
import * as S from './shaders.js';
import { STRANDS, POINTS, makeCamera, sunAt, skyAt, headAt, shapeAt, signalAt, relaxAt, bulgeAt, widthAt, journeyPoint, citiesPoint, westPoint, P, clamp, smooth, geo, PLACES } from './timeline.js';

const REGIONS = [['caspian', 34, 56], ['malaya', 86, 21], ['europe', -14, 68]]; // west, north; 36 degrees square
// Sky colours in linear light: horizon then zenith, for dusk, night, first light and morning.
const SKY_LOW = ['#c4703c', '#16294a', '#e0935f', '#f8e6bd'], SKY_HIGH = ['#0b3b43', '#070d1c', '#24405f', '#b4d5ea'];
export const LINE = '#ff6f43';

export function createScene(canvas, { phone, width, height, base = './' }) {
  const renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = SRGBColorSpace;
  const gl = renderer.getContext();
  const scene = new Scene(), camera = new PerspectiveCamera(36, 1, 0.004, 12);
  let wait = 0.45, cameraPath = makeCamera(phone), size = [width, height], dpr = 1, lite = phone;

  const blank = (rgb) => { const t = new DataTexture(new Uint8Array([...rgb, 255]), 1, 1); t.needsUpdate = true; return t; };
  const shared = { uSun: { value: new Vector3() }, uSky: { value: 0 }, uRes: { value: new Vector2() }, uCam: { value: new Vector3() } };

  // Sky: one triangle that covers the screen.
  const skyGeo = new BufferGeometry();
  skyGeo.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const unproject = { value: camera.projectionMatrixInverse.clone() };
  const sky = new Mesh(skyGeo, new ShaderMaterial({
    uniforms: { ...shared, uUnproject: unproject, uSkyLow: { value: SKY_LOW.map((c) => new Color(c)) }, uSkyHigh: { value: SKY_HIGH.map((c) => new Color(c)) } },
    vertexShader: S.skyVertex, fragmentShader: S.skyFragment, depthTest: false, depthWrite: false,
  }));

  const earthUniforms = {
    ...shared, uDay: { value: blank([8, 20, 26]) }, uNight: { value: blank([0, 0, 0]) }, uClouds: { value: blank([0, 0, 0]) }, uCloudShift: { value: 0 },
    uPatchDay: { value: REGIONS.map(() => blank([0, 0, 0])) }, uPatchNight: { value: REGIONS.map(() => blank([0, 0, 0])) },
    uPatch: { value: REGIONS.map(([, w, n]) => new Vector4(w, n, 36, 0)) }, uPatchOn: { value: [0, 0, 0] },
  };
  // three.js starts its sphere at longitude -90 in this frame; turn the mesh data so latitude and longitude match geo().
  const ball = new SphereGeometry(1, phone ? 192 : 256, phone ? 128 : 192);
  const uv = ball.attributes.uv, pos = ball.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    const lng = (uv.getX(i) - 0.5) * Math.PI * 2, lat = (uv.getY(i) - 0.5) * Math.PI;
    pos.setXYZ(i, Math.cos(lat) * Math.sin(lng), Math.sin(lat), Math.cos(lat) * Math.cos(lng));
  }
  const earth = new Mesh(ball, new ShaderMaterial({ uniforms: earthUniforms, vertexShader: S.earthVertex, fragmentShader: S.earthFragment }));
  const air = new Mesh(new SphereGeometry(1.06, 96, 64), new ShaderMaterial({
    uniforms: { ...shared, uTop: { value: 1.045 } }, vertexShader: S.airVertex, fragmentShader: S.airFragment, side: BackSide, transparent: true, depthTest: false, depthWrite: false,
    blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 205, // one, one minus source alpha
  }));

  // The line: one ribbon geometry, every shape stored in one texture, morphed on the GPU.
  const data = new Float32Array(POINTS * STRANDS * 7 * 4);
  const shapes = new DataTexture(data, POINTS, STRANDS * 7, RGBAFormat, FloatType);
  shapes.minFilter = shapes.magFilter = NearestFilter;
  const setShape = (k, fn) => {
    for (let s = 0; s < STRANDS; s += 1) for (let i = 0; i < POINTS; i += 1) data.set(fn(i / (POINTS - 1), s), ((k * STRANDS + s) * POINTS + i) * 4);
    shapes.needsUpdate = true;
  };
  setShape(0, journeyPoint); setShape(1, citiesPoint);
  setShape(2, (t) => [t * 1.6 - 0.8, 0, 0]); setShape(3, (t) => [t * 2.4 - 1.2, 0, 0]);
  setShape(4, (t) => westPoint(t, 0.16)); setShape(5, (t) => westPoint(t, 1));
  setShape(6, (t, s) => journeyPoint(t, s, 0)); // the journey with its braid relaxed

  const lineUniforms = {
    ...shared, uShapes: { value: shapes }, uShape: { value: 0 }, uPoints: { value: POINTS }, uStrands: { value: STRANDS }, uHead: { value: 0 }, uPlaneDepth: { value: 0.1 },
    uLens: { value: new Vector4() }, uCamWorld: { value: camera.matrixWorld }, uWidth: { value: 0.0008 }, uPixel: { value: 0.001 }, uColor: { value: new Color(LINE) },
    uSignal: { value: 0 }, uWiring: { value: 0 }, uTip: { value: 1 }, uTipOn: { value: 1 }, uOrigin: { value: 0 }, uOriginOn: { value: 0 }, uRelax: { value: 0 }, uBulge: { value: 1 }, uAspect: { value: 1 }, uFan: { value: 0 }, uPlace: { value: new Vector3() }, uThin: { value: 1 }, uStep: { value: 1 },
  };
  const ribbon = new InstancedBufferGeometry(), index = [], at = [], side = [];
  for (let i = 0; i < POINTS; i += 1) { at.push(i, i); side.push(-1, 1); if (i < POINTS - 1) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
  ribbon.setAttribute('position', new BufferAttribute(new Float32Array(POINTS * 6), 3));
  ribbon.setAttribute('aIndex', new BufferAttribute(new Float32Array(at), 1));
  ribbon.setAttribute('aSide', new BufferAttribute(new Float32Array(side), 1));
  ribbon.setAttribute('aStrand', new InstancedBufferAttribute(new Float32Array(STRANDS), 1));
  ribbon.setIndex(index); ribbon.instanceCount = STRANDS;
  const line = new Mesh(ribbon, new ShaderMaterial({ uniforms: lineUniforms, vertexShader: S.lineVertex, fragmentShader: S.lineFragment, transparent: true, side: DoubleSide, depthFunc: LessEqualDepth }));
  const quad = new InstancedBufferGeometry();
  quad.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
  quad.setAttribute('aCorner', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  quad.setAttribute('aStrand', new InstancedBufferAttribute(new Float32Array(STRANDS), 1));
  quad.setIndex([0, 1, 2, 0, 2, 3]); quad.instanceCount = STRANDS;
  const tip = new Mesh(quad, new ShaderMaterial({ uniforms: lineUniforms, vertexShader: S.tipVertex, fragmentShader: S.tipFragment, transparent: true, depthWrite: false }));

  // Chalus itself: the point of light the line leaves from.
  const origin = new Mesh(quad.clone(), new ShaderMaterial({ uniforms: { ...lineUniforms, uOrigin: { value: 1 }, uOriginOn: { value: 1 } }, vertexShader: S.tipVertex, fragmentShader: S.tipFragment, transparent: true, depthWrite: false }));
  origin.geometry.instanceCount = 1;
  // Frankfurt: lit, and not yet reached.
  const goal = new Mesh(origin.geometry, origin.material.clone());
  goal.material.uniforms = { ...lineUniforms, uOrigin: { value: 1 }, uOriginOn: { value: 0 }, uPlace: { value: new Vector3(...geo(PLACES.frankfurt, 0.002)) } };
  [sky, earth, air, line, tip, origin, goal].forEach((m, i) => { m.renderOrder = i; m.frustumCulled = false; m.matrixAutoUpdate = false; m.material.transparent = i > 1; scene.add(m); });

  async function load(name, color, wrap) {
    const image = await (await fetch(`${base}earth/${name}.webp`)).blob().then((b) => createImageBitmap(b, { imageOrientation: 'flipY', colorSpaceConversion: 'none' }));
    const t = new Texture(image);
    t.flipY = false; t.colorSpace = color ? SRGBColorSpace : NoColorSpace; t.generateMipmaps = true;
    t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.wrapS = wrap ? RepeatWrapping : ClampToEdgeWrapping;
    t.anisotropy = Math.min(lite ? 4 : 8, renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true; renderer.initTexture(t); image.close();
    return t;
  }
  const put = async (slot, i, name, color, wrap) => {
    const t = await load(name, color, wrap);
    if (i == null) slot.value = t; else slot.value[i] = t;
  };
  const region = async (i) => {
    const s = lite ? '-1k' : '';
    await Promise.all([put(earthUniforms.uPatchDay, i, `${REGIONS[i][0]}-day${s}`, true), put(earthUniforms.uPatchNight, i, `${REGIONS[i][0]}-night${s}`, true)]);
    earthUniforms.uPatchOn.value[i] = 1;
  };
  const u = earthUniforms;
  // First the small globe and the Caspian, enough for the opening frame; the rest follows.
  const ready = Promise.all([put(u.uDay, null, 'day-2k', true, true), put(u.uNight, null, 'night-2k', true, true), put(u.uClouds, null, 'clouds-1k', false, true), region(0)]);
  const sharpen = async (redraw) => {
    await region(1); redraw(); await region(2); redraw();
    if (lite) return;
    await put(u.uClouds, null, 'clouds', false, true); await put(u.uNight, null, 'night-4k', true, true); await put(u.uDay, null, 'day-4k', true, true); redraw();
  };

  function resize(w, h, ratio) {
    size = [w, h]; dpr = ratio;
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false);
    shared.uRes.value.set(w * ratio, h * ratio);
  }
  const up = new Vector3(), look = new Vector3();
  function pose(p) {
    const c = cameraPath(p);
    camera.position.fromArray(c.pos); up.fromArray(c.up); look.fromArray(c.look);
    camera.up.copy(up); camera.fov = c.fov; camera.aspect = size[0] / size[1]; camera.lookAt(look);
    camera.near = Math.min(0.02, c.altitude * 0.08); camera.updateProjectionMatrix();
    // Slide the picture without turning the camera, to leave clear sky for the type.
    camera.projectionMatrix.elements[8] = -c.shift[0]; camera.projectionMatrix.elements[9] = -c.shift[1];
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
    return c;
  }
  // Draw the frame for progress p. `intro` (0 to 1) grows the line on load; `approved` is the visitor's own push on the signal.
  function render(p, { intro = 1, approved = 0, line: showLine = true } = {}) {
    const c = pose(p), m = camera.projectionMatrix.elements;
    shared.uSun.value.fromArray(sunAt(p)); shared.uSky.value = skyAt(p); shared.uCam.value.copy(camera.position);
    unproject.value.copy(camera.matrixWorld).multiply(camera.projectionMatrixInverse);
    earthUniforms.uCloudShift.value = p * 0.03 + 0.004;
    const L = lineUniforms, shape = shapeAt(p);
    L.uHead.value = Math.max(0.0005, headAt(p) * intro); L.uShape.value = shape; L.uRelax.value = relaxAt(p); L.uBulge.value = bulgeAt(p);
    L.uLens.value.set(m[0], m[5], m[8], m[9]); L.uPlaneDepth.value = c.altitude * 0.8;
    L.uPixel.value = (2 / m[5]) / size[1]; L.uWidth.value = camera.position.distanceTo(look) * 0.0034 * widthAt(p); L.uThin.value = widthAt(p);
    const signal = Math.max(signalAt(p), approved ? 0.5 + approved * 0.5 : 0); // it rests against the button, not behind it
    L.uSignal.value = signal <= 0.5 ? signal * 2 * wait : wait + (signal - 0.5) * 2 * (1 - wait);
    L.uAspect.value = size[0] / size[1]; L.uFan.value = clamp(1 - Math.abs(shape - 1) * 1.4);
    L.uWiring.value = smooth(P(7, 0.12), P(7, 0.18), p) * (1 - smooth(P(7, 0.49), P(7, 0.56), p));
    L.uTipOn.value = L.uHead.value > 0.998 ? (shape >= 3 ? smooth(3.25, 3.5, shape) : clamp(1 - Math.abs(shape - 1))) : 1;
    goal.visible = showLine && shape > 4; goal.material.uniforms.uOriginOn.value = smooth(4.7, 5, shape);
    // Strands that lie on one another are drawn once, so the edge stays smooth; the braid's two pass over and under.
    L.uStep.value = shape <= 0 ? STRANDS / 2 : shape >= 3 || (shape >= 2 && L.uBulge.value === 0) ? STRANDS : 1;
    ribbon.instanceCount = quad.instanceCount = STRANDS / L.uStep.value; line.material.depthWrite = shape <= 0;
    origin.visible = showLine && shape < 1; origin.material.uniforms.uOriginOn.value = 1 - smooth(0.2, 1, shape);
    line.visible = tip.visible = showLine;
    renderer.render(scene, camera);
  }
  return { setWait: (v) => { wait = v; }, render, resize, ready, sharpen, setShape, pose, gl, renderer, setPhone: (v) => { cameraPath = makeCamera(v); }, setCamera: (f) => { cameraPath = f; }, get dpr() { return dpr; } };
}
