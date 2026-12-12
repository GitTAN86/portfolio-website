// Sphere maths for the globe. Plain {x, y, z} objects so it runs without
// three.js (tests, server render); the scene copies them into Vector3s.

const DEG = Math.PI / 180;

// y is up; latitude 0, longitude 0 faces the camera on +z; longitude 90 is +x.
export function latLngToVector(lat, lng, radius) {
  const phi = lat * DEG;
  const lambda = lng * DEG;
  return {
    x: radius * Math.cos(phi) * Math.sin(lambda),
    y: radius * Math.sin(phi),
    z: radius * Math.cos(phi) * Math.cos(lambda),
  };
}

// Great-circle path from a to b, lifted off the surface so it reads as a
// flight: the lift peaks mid-way and grows with the distance flown.
export function arcPoints(a, b, radius, segments = 64) {
  const start = latLngToVector(a.lat, a.lng, 1);
  const end = latLngToVector(b.lat, b.lng, 1);
  const dot = Math.min(1, Math.max(-1, start.x * end.x + start.y * end.y + start.z * end.z));
  const angle = Math.acos(dot);
  const sinAngle = Math.sin(angle);
  const lift = radius * 0.15 * (angle / Math.PI) * 2;

  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    // Slerp; for (nearly) identical points fall back to linear blending.
    const wa = sinAngle < 1e-6 ? 1 - t : Math.sin((1 - t) * angle) / sinAngle;
    const wb = sinAngle < 1e-6 ? t : Math.sin(t * angle) / sinAngle;
    const x = wa * start.x + wb * end.x;
    const y = wa * start.y + wb * end.y;
    const z = wa * start.z + wb * end.z;
    const length = Math.hypot(x, y, z) || 1;
    const r = radius + lift * Math.sin(Math.PI * t);
    points.push({ x: (x / length) * r, y: (y / length) * r, z: (z / length) * r });
  }
  return points;
}
