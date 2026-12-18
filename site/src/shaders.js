const common = /* glsl */ `
  precision highp float;
  uniform vec3 uSun; uniform float uSky; uniform vec2 uRes;
  const float PI = 3.14159265;
  vec3 toScreen(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
  float dither() { return (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; }
  vec3 film(vec3 c) { return 1.0 - exp(-c); }
`;

// ---------------------------------------------------------------- sky
export const skyVertex = /* glsl */ `
  varying vec3 vRay; uniform mat4 uUnproject; uniform vec3 uCam;
  void main() { vec4 w = uUnproject * vec4(position.xy, 1.0, 1.0); vRay = w.xyz / w.w - uCam; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;
export const skyFragment = /* glsl */ `${common}
  varying vec3 vRay; uniform vec3 uCam; uniform vec3 uSkyLow[4]; uniform vec3 uSkyHigh[4];
  vec3 pick(vec3 c[4]) { return uSky < 1.0 ? mix(c[0], c[1], uSky) : uSky < 2.0 ? mix(c[1], c[2], uSky - 1.0) : mix(c[2], c[3], uSky - 2.0); }
  void main() {
    vec3 rd = normalize(vRay), up = normalize(uCam);
    float limb = asin(min(1.0, 1.0 / length(uCam)));
    float lift = acos(clamp(dot(rd, -up), -1.0, 1.0)) - limb;          // angle above the horizon
    float toSun = dot(rd, uSun);
    float dawn = clamp((uSky - 1.0) * 0.5, 0.0, 1.0), dusk = max(0.0, 1.0 - uSky);
    float low = exp(-max(lift, 0.0) * mix(13.0, 4.2, dawn));
    low *= mix(1.0, 0.30 + 0.70 * smoothstep(-0.2, 0.95, toSun), dusk);  // dusk colour gathers where the sun went
    vec3 col = mix(pick(uSkyHigh), pick(uSkyLow), low);
    float disc = smoothstep(0.99962, 0.99978, toSun);
    float halo = exp(-(1.0 - toSun) * 260.0) * 0.55 + exp(-(1.0 - toSun) * 22.0) * 0.28;
    col += vec3(1.0, 0.80, 0.48) * (disc * 1.4 + halo) * smoothstep(0.15, 0.7, dawn);
    gl_FragColor = vec4(toScreen(clamp(col, 0.0, 1.0)) + dither(), 1.0);
  }
`;

// ---------------------------------------------------------------- Earth
export const earthVertex = /* glsl */ `
  varying vec3 vPos; varying vec2 vUv;
  void main() { vPos = position; vUv = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const earthFragment = /* glsl */ `${common}
  varying vec3 vPos; varying vec2 vUv; uniform vec3 uCam; uniform float uCloudShift;
  uniform sampler2D uDay, uNight, uClouds;
  uniform sampler2D uPatchDay[3]; uniform sampler2D uPatchNight[3]; uniform vec4 uPatch[3]; uniform float uPatchOn[3];
  float feather(vec2 q) { vec2 e = smoothstep(0.0, 0.14, q) * smoothstep(0.0, 0.14, 1.0 - q); return e.x * e.y; }
  void main() {
    vec3 n = normalize(vPos), v = normalize(uCam - vPos);
    vec3 day = texture2D(uDay, vUv).rgb, night = texture2D(uNight, vUv).rgb;
    vec2 ll = vec2(atan(n.x, n.z), asin(clamp(n.y, -1.0, 1.0))) * 180.0 / PI;
    #define PATCH(i) { vec2 q = vec2((ll.x - uPatch[i].x) / uPatch[i].z, 1.0 - (uPatch[i].y - ll.y) / uPatch[i].z); \
      vec3 pd = texture2D(uPatchDay[i], q).rgb, pn = texture2D(uPatchNight[i], q).rgb; float k = feather(q) * uPatchOn[i]; day = mix(day, pd, k); night = mix(night, pn, k); }
    PATCH(0) PATCH(1) PATCH(2)

    float mu = dot(n, uSun);
    float lum = dot(day, vec3(0.3, 0.55, 0.15));
    float sea = smoothstep(0.008, 0.05, day.b - day.r * 1.15);
    day = mix(day * vec3(1.06, 1.0, 0.92), vec3(0.004, 0.034, 0.045) + vec3(0.01, 0.10, 0.13) * day.b, sea);

    // Sunlight reddens as it grazes, and is gone just past the terminator.
    float lit = smoothstep(-0.09, 0.30, mu);
    vec3 warm = mix(vec3(1.0, 0.36, 0.13), vec3(1.0, 0.93, 0.82), smoothstep(0.0, 0.42, mu));
    vec3 light = warm * lit * (0.5 + 2.1 * max(mu, 0.0) + (0.35 + 0.55 * smoothstep(1.5, 3.0, uSky)) * (1.0 - smoothstep(0.0, 0.3, mu)));

    float cloud = texture2D(uClouds, vUv + vec2(uCloudShift, 0.0)).r;
    vec3 toLight = normalize(uSun - n * mu);
    float shade = texture2D(uClouds, vUv + vec2(uCloudShift, 0.0) + vec2(dot(toLight, normalize(vec3(n.z, 0.0, -n.x))), toLight.y) * 0.0016).r;
    cloud = smoothstep(0.22, 0.95, cloud); shade = smoothstep(0.22, 0.95, shade);

    vec3 col = day * light * 1.75 * (1.0 - 0.55 * shade);
    vec3 h = normalize(v + uSun);
    float facing = max(dot(n, h), 0.0);
    float fres = 0.04 + 0.96 * pow(1.0 - max(dot(v, h), 0.0), 5.0);
    col += warm * lit * sea * (1.0 - cloud) * (pow(facing, 420.0) * 1.8 + pow(facing, 60.0) * 0.5) * (0.25 + fres * 1.6);

    float dark = 1.0 - smoothstep(-0.20, -0.02, mu);
    float lamp = max(0.0, dot(night, vec3(0.45, 0.4, 0.15)) - 0.022);
    vec3 moon = mix(day * vec3(0.10, 0.13, 0.19), vec3(0.0012, 0.0042, 0.0085), sea);
    vec3 lamps = vec3(1.0, 0.47, 0.15) * lamp * 1.5 + vec3(1.0, 0.72, 0.42) * lamp * lamp * 2.6;
    col += (moon * 0.8 + lamps * (1.0 - cloud * 0.72)) * dark;

    vec3 cloudCol = warm * lit * (0.28 + 1.15 * max(mu, 0.0)) + vec3(0.006, 0.010, 0.018) * dark;
    col = mix(col, cloudCol, cloud * 0.82);
    col = film(col * 1.25);
    col *= mix(1.0, 0.62, smoothstep(0.15, 0.7, mu) * (1.0 - smoothstep(0.0, 1.0, uSky))); // hold the desert's detail on the sunlit side at dusk
    gl_FragColor = vec4(toScreen(col) + dither(), 1.0);
  }
`;

// ---------------------------------------------------------------- atmosphere
export const airVertex = /* glsl */ `
  varying vec3 vPos; void main() { vPos = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }
`;
export const airFragment = /* glsl */ `${common}
  varying vec3 vPos; uniform vec3 uCam; uniform float uTop;
  const vec3 BETA = vec3(5.6, 13.0, 30.0);
  vec2 hit(vec3 o, vec3 d, float r) { float b = dot(o, d), c = dot(o, o) - r * r, q = b * b - c; if (q < 0.0) return vec2(1e5, -1e5); q = sqrt(q); return vec2(-b - q, -b + q); }
  void main() {
    vec3 rd = normalize(vPos - uCam);
    vec2 shell = hit(uCam, rd, uTop), ground = hit(uCam, rd, 1.0);
    float t0 = max(shell.x, 0.0), t1 = shell.y;
    if (ground.x > 0.0 && ground.x < 1e4) t1 = min(t1, ground.x);
    if (t1 <= t0) discard;
    const int N = 12; float ds = (t1 - t0) / float(N);
    const float H = 0.0042;
    vec3 sum = vec3(0.0); float haze = 0.0, depth = 0.0;
    for (int i = 0; i < N; i++) {
      vec3 q = uCam + rd * (t0 + (float(i) + 0.5) * ds); float r = length(q);
      float d = exp(-(r - 1.0) / H) * ds; depth += d;
      float mu = dot(q / r, uSun);
      float path = exp(-(r - 1.0) / H) * H / (max(mu, 0.0) + 0.045);
      float shadow = smoothstep(-0.13, 0.07, mu);
      vec3 through = exp(-BETA * (path * 6.5 + depth * 1.6));
      sum += through * d * shadow; haze += d * shadow * exp(-path * 34.0);
    }
    float c = dot(rd, uSun);
    vec3 glow = sum * BETA * (0.75 * (1.0 + c * c)) * 2.6;
    float g = 0.76; glow *= 0.5; glow += vec3(1.0, 0.56, 0.24) * haze * 1.1 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.5;
    // A trace of airglow keeps the limb readable at night.
    glow += vec3(0.05, 0.13, 0.22) * depth * 1.5 * (1.0 - smoothstep(0.8, 1.6, uSky));
    float a = 1.0 - exp(-depth * 11.0);
    gl_FragColor = vec4(toScreen(film(glow * (1.0 - 0.6 * smoothstep(1.0, 3.0, uSky)))) + dither(), a * 0.75);
  }
`;

// ---------------------------------------------------------------- the line
const linePoint = /* glsl */ `
  uniform sampler2D uShapes; uniform float uShape, uPlaneDepth, uPoints, uStrands, uHead, uRelax, uStep, uBulge, uAspect; uniform vec4 uLens; uniform mat4 uCamWorld; uniform vec3 uCam;
  // Between the product and Europe the line swings round like a needle, so its live end points west and it never folds.
  float uTurnOf(int k) { return k == 3 ? clamp(uShape - 3.0, 0.0, 1.0) * 3.14159265 : 0.0; }
  vec3 shapeAt(int k, int s, int i) {
    vec4 q = texelFetch(uShapes, ivec2(clamp(i, 0, int(uPoints) - 1), k * int(uStrands) + s), 0);
    if (k == 2 || k == 3) { // drawn on the glass: normalised screen coordinates plus this wire's own offset, placed in front of the camera
      q.xy += q.zw * uBulge;
      float a = uTurnOf(k); vec2 r = vec2(q.x * uAspect, q.y); q.xy = vec2((r.x * cos(a) - r.y * sin(a)) / uAspect, r.x * sin(a) + r.y * cos(a));
      vec3 view = vec3((q.x + uLens.z) * uPlaneDepth / uLens.x, (q.y + uLens.w) * uPlaneDepth / uLens.y, -uPlaneDepth);
      return (uCamWorld * vec4(view, 1.0)).xyz;
    }
    return q.xyz;
  }
  vec3 pointAt(int s, int i) {
    int k = int(min(floor(uShape), 4.0)); float m = clamp(uShape - float(k), 0.0, 1.0);
    vec3 a = shapeAt(k, s, i);
    if (k == 0 && uRelax > 0.0) a = mix(a, shapeAt(6, s, i), uRelax);
    if (m <= 0.0) return a;
    float lag = k == 0 ? float(s) * 0.035 : 0.0;
    m = clamp((m - lag) / (1.0 - 0.245 * step(0.5, float(k == 0 ? 1 : 0))), 0.0, 1.0);
    vec3 b = shapeAt(k + 1, s, i);
    if (k == 1 || k == 2 || k == 3) return mix(a, b, m);
    return normalize(mix(normalize(a), normalize(b), m)) * mix(length(a), length(b), m); // stay above the ground
  }
`;
export const lineVertex = /* glsl */ `${linePoint}
  attribute float aIndex, aSide; uniform float uWidth, uPixel, uThin;
  varying float vSide, vT, vFade; varying vec3 vAcross, vToCam;
  void main() {
    int s = gl_InstanceID * int(uStep), i = int(aIndex);
    vec3 p = pointAt(s, i), q0 = pointAt(s, i - 1), q1 = pointAt(s, i + 1);
    vec3 toCam = uCam - p; float dist = length(toCam);
    vec3 across = normalize(cross(q1 - q0, toCam) + 1e-9);
    vT = aIndex / (uPoints - 1.0);
    float px = dist * uPixel;                               // the size of one pixel at this distance
    float taper = smoothstep(0.0, min(0.035, uHead * 0.22), uHead - vT);
    float w = clamp(uWidth, px * 1.0, px * 7.0 * uThin) * mix(0.35, 1.0, uHead >= 0.999 ? 1.0 : taper);
    w *= mix(0.3, 1.0, max(smoothstep(0.0, 0.03, vT), smoothstep(1.0, 2.0, uShape))); // leaves Chalus as a hairline
    vFade = w / px;
    vSide = aSide * (1.0 + 1.0 / vFade); vAcross = across; vToCam = toCam / dist;
    gl_Position = projectionMatrix * viewMatrix * vec4(p + across * aSide * (w + px), 1.0);
  }
`;
export const lineFragment = /* glsl */ `${common}
  varying float vSide, vT, vFade; varying vec3 vAcross, vToCam; uniform vec3 uColor; uniform float uHead, uSignal, uWiring, uFan;
  void main() {
    if (vT > uHead) discard;
    float a = clamp((1.0 + 1.0 / vFade - abs(vSide)) * vFade * 0.5 + 0.0, 0.0, 1.0);
    a = smoothstep(0.0, 1.0, a); if (a < 0.02) discard;
    float v = clamp(vSide, -1.0, 1.0);
    vec3 n = vAcross * v + vToCam * sqrt(1.0 - v * v);
    float sun = max(dot(n, uSun), 0.0);
    vec3 col = uColor * (0.74 + 0.22 * sqrt(1.0 - v * v) + 0.30 * sun);
    col += uColor * 0.5 * exp(-(uHead - vT) * 90.0) * step(uHead, 0.998);
    float ahead = smoothstep(-0.004, 0.012, vT - uSignal);
    col *= 1.0 - 0.62 * uFan * (1.0 - smoothstep(0.47, 0.5, vT)); // the flown stretch steps back while the eight are open
    col = mix(col, uColor * 0.34, ahead * uWiring);
    col += vec3(1.0, 0.82, 0.62) * exp(-pow((vT - uSignal) * 70.0, 2.0)) * uWiring;
    gl_FragColor = vec4(toScreen(min(col, 1.0)), a);
  }
`;
export const tipVertex = /* glsl */ `${linePoint}
  attribute vec2 aCorner; varying vec2 vCorner; uniform float uPixel, uTip, uOrigin; uniform vec3 uPlace;
  void main() {
    vCorner = aCorner; float f = uHead * (1.0 - uOrigin) * (uPoints - 1.0); int i = int(floor(f));
    vec3 p = mix(pointAt(gl_InstanceID * int(uStep), i), pointAt(gl_InstanceID * int(uStep), i + 1), fract(f));
    if (uOrigin > 0.5 && length(uPlace) > 0.5) p = uPlace;
    vec4 c = viewMatrix * vec4(p, 1.0); c.xy += aCorner * uPixel * -c.z * 11.0 * mix(uTip, 1.7, uOrigin); gl_Position = projectionMatrix * c;
  }
`;
export const tipFragment = /* glsl */ `${common}
  varying vec2 vCorner; uniform vec3 uColor; uniform float uTipOn, uOrigin, uOriginOn;
  void main() {
    float d = length(vCorner) * 11.0; float core = 1.0 - smoothstep(2.6, 3.8, d); float soft = exp(-d * 0.42) * 0.55 * (1.0 - smoothstep(8.0, 11.0, d));
    float a = max(core, soft) * mix(uTipOn, uOriginOn, uOrigin); if (a < 0.01) discard;
    gl_FragColor = vec4(toScreen(mix(uColor, vec3(1.0, 0.86, 0.70), core * 0.8)), a);
  }
`;
