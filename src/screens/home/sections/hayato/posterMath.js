// Adapted from the compiled hayato-demo landing scene. Only the opening sequence is included.

const clamp = (e, t, n) => Math.min(n, Math.max(t, e));

const lerp = (e, t, n) => e + (t - e) * n;

const smoothStep = (e, t, n) => {
  let r = clamp((n - e) / (t - e), 0, 1);
  return r * r * (3 - 2 * r);
};

function seededRandom(e) {
  let t = e | 0;
  return () => {
    t = t + 1831565813 | 0;
    let e = t;
    e = Math.imul(e ^ e >>> 15, e | 1);
    e ^= e + Math.imul(e ^ e >>> 7, e | 61);
    return ((e ^ e >>> 14) >>> 0) / 4294967296;
  };
}

const dot = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];

const cross = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];

const scaleVector = (e, t) => [e[0] * t, e[1] * t, e[2] * t];

const unitVector = e => scaleVector(e, 1 / Math.max(1e-12, Math.sqrt(dot(e, e))));

const multiplyQuaternions = (e, t) => [e[3] * t[0] + e[0] * t[3] + e[1] * t[2] - e[2] * t[1], e[3] * t[1] - e[0] * t[2] + e[1] * t[3] + e[2] * t[0], e[3] * t[2] + e[0] * t[1] - e[1] * t[0] + e[2] * t[3], e[3] * t[3] - e[0] * t[0] - e[1] * t[1] - e[2] * t[2]];

const normalizeQuaternion = e => {
  let t = Math.hypot(e[0], e[1], e[2], e[3]);
  return [e[0] / t, e[1] / t, e[2] / t, e[3] / t];
};

function rotateVector(e, t) {
  let [n, r, i, a] = e,
    o = scaleVector(cross([n, r, i], t), 2),
    s = cross([n, r, i], o);
  return [t[0] + a * o[0] + s[0], t[1] + a * o[1] + s[1], t[2] + a * o[2] + s[2]];
}

function fromEuler(e, t, n) {
  let [r, i, a] = [Math.cos(e / 2), Math.cos(t / 2), Math.cos(n / 2)],
    [o, s, c] = [Math.sin(e / 2), Math.sin(t / 2), Math.sin(n / 2)];
  return [o * i * a + r * s * c, r * s * a - o * i * c, r * i * c + o * s * a, r * i * a - o * s * c];
}

function rotationVector(e) {
  let t = Math.sqrt(dot(e, e));
  if (t < 1e-9) return [0, 0, 0, 1];
  let n = Math.sin(t / 2) / t;
  return [e[0] * n, e[1] * n, e[2] * n, Math.cos(t / 2)];
}

function mixRotation(e, t, n) {
  let r = e[0] * t[0] + e[1] * t[1] + e[2] * t[2] + e[3] * t[3] < 0 ? -1 : 1;
  return normalizeQuaternion([0, 1, 2, 3].map(i => e[i] * (1 - n) + t[i] * r * n));
}

const cameraDistance = 1e3;

const goldenAngle = Math.PI * (3 - Math.sqrt(5));

const exponent = .6;

const offset = .35;

const initialZoom = .55;

const scaleRange = [.7, 1.2];

const releaseAngle = 50 * Math.PI / 180;

const makeCard = (e, t, n, r, i) => ({
  key: e,
  picture: t,
  at: n,
  q: r,
  size: i,
  bend: 0,
  axis: 0,
  flutter: 0,
  phase: 0,
  corner: 0,
  clip: 0,
  haze: 0,
  shape: null,
  tube: null
});

function poseToCard(e, t) {
  return {
    ...makeCard(e.n, e.picture, [e.x / e.m, -e.y / e.m, cameraDistance - cameraDistance / e.m], e.q, t),
    bend: e.bend,
    axis: e.axis,
    flutter: e.flutter,
    phase: e.phase,
    ...(e.shows === void 0 ? {} : {
      shows: e.shows
    }),
    tube: e.toward < 1 ? {
      along: e.s,
      heading: e.angle,
      roll: e.roll,
      size: t,
      pushed: [e.pushed[0] / e.m, -e.pushed[1] / e.m],
      toward: e.toward
    } : null
  };
}

function cardCorners(card, width, height) {
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => {
    const offset = rotateVector(card.q, [x * width * card.size / 2, y * height * card.size / 2, 0]);
    return card.at.map((value, index) => value + offset[index]);
  });
}

export {
  seededRandom, unitVector, cross, scaleVector, goldenAngle, lerp, scaleRange,
  clamp, initialZoom, releaseAngle, cameraDistance, multiplyQuaternions,
  rotationVector, fromEuler, offset, exponent, smoothStep, dot, rotateVector,
  normalizeQuaternion, mixRotation, poseToCard, cardCorners,
};
