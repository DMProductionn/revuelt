// Adapted from the compiled hayato-demo landing scene. Only the opening sequence is included.
import { DataTexture, Vector2, Vector3, Vector4, ShaderMaterial, Mesh, PlaneGeometry, Scene, OrthographicCamera, WebGLRenderTarget, HalfFloatType, InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage, DataArrayTexture, LinearFilter, LinearMipmapLinearFilter } from "three";

import { seededRandom, unitVector, cross, scaleVector, goldenAngle, lerp, scaleRange, clamp, initialZoom, releaseAngle, cameraDistance, multiplyQuaternions, rotationVector, fromEuler, offset, exponent, smoothStep, dot, rotateVector, normalizeQuaternion, mixRotation, poseToCard, cardCorners } from "./posterMath";

const emptyTexture = new DataTexture(new Uint8Array(4), 1, 1);

emptyTexture.needsUpdate = true;

const up = 4;

const dp = `
void main() {
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const fp = (e, t) => `
precision highp float;
uniform sampler2D from;
uniform vec2 texel;
void main() {
  vec2 base = floor(gl_FragCoord.xy) * ${e}.0;
  float any = 0.0;
  for (int j = 0; j < ${e / 2}; j++) {
    for (int i = 0; i < ${e / 2}; i++) {
      any = max(any, texture2D(from, (base + vec2(float(i), float(j)) * 2.0 + 1.0) * texel).${t});
    }
  }
  gl_FragColor = vec4(any > 0.0 ? 1.0 : 0.0);
}
`;

function createMask() {
  let e = (e, t) => new ShaderMaterial({
      uniforms: {
        from: {
          value: emptyTexture
        },
        texel: {
          value: new Vector2()
        }
      },
      vertexShader: dp,
      fragmentShader: fp(e, t),
      depthTest: false,
      depthWrite: false
    }),
    t = e(up, `a`),
    n = e(32 / up, `r`),
    r = new Mesh(new PlaneGeometry(2, 2), t);
  r.frustumCulled = false;
  let i = new Scene();
  i.add(r);
  let a = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    o = null,
    s = null,
    c = (e, t, n) => e && e.width === t && e.height === n ? e : (e?.dispose(), new WebGLRenderTarget(t, n, {
      depthBuffer: false
    }));
  return {
    of(e, l, u, d) {
      o = c(o, Math.ceil(u / up), Math.ceil(d / up));
      s = c(s, Math.ceil(o.width / (32 / up)), Math.ceil(o.height / (32 / up)));
      r.material = t;
      t.uniforms.from.value = l;
      t.uniforms.texel.value.set(1 / u, 1 / d);
      e.setRenderTarget(o);
      e.render(i, a);
      r.material = n;
      n.uniforms.from.value = o.texture;
      n.uniforms.texel.value.set(1 / o.width, 1 / o.height);
      e.setRenderTarget(s);
      e.render(i, a);
      return s;
    },
    dispose() {
      o?.dispose();
      s?.dispose();
      r.geometry.dispose();
      t.dispose();
      n.dispose();
    }
  };
}

const mp = 160;

const hp = 1700;

const gp = 12;

const _p = .35;

const vp = _p * 7;

const yp = e => {
  let t = Math.max(e.width, e.height);
  return {
    width: Math.max(1, Math.round(e.width / t * mp)),
    height: Math.max(1, Math.round(e.height / t * mp))
  };
};

function createFlow() {
  let e = null,
    t = 1 / 0;
  return {
    feed(n, r, i) {
      t += n;
      if (!r.active) {
        e = null;
        return {
          from: [0, 0],
          to: [0, 0],
          force: [0, 0],
          live: t < vp
        };
      }
      let a = [r.x, i.height - r.y],
        o = e ?? a;
      e = a;
      let s = Math.hypot(r.vx, r.vy);
      if (s < gp) return {
        from: o,
        to: a,
        force: [0, 0],
        live: t < vp
      };
      t = 0;
      let c = Math.min(1, hp / s);
      return {
        from: o,
        to: a,
        force: [r.vx * c, -r.vy * c],
        live: true
      };
    }
  };
}

const xp = {
  lens: .2,
  spread: .42,
  nearSmear: .24,
  nearSplit: .22,
  edge: .2,
  farSmear: .028,
  farSplit: .03,
  wakeShift: .011,
  wakeRays: .03,
  wakeMost: .035,
  wakeGlint: .035,
  noseSplit: .25,
  noseApart: 20,
  noseRound: .08
};

const lensPull = (e, t) => xp.lens * Math.exp(-((e / t) ** 2) / (2 * xp.spread ** 2));

const Cp = 16;

const wp = [4, 8];

const Tp = .3;

const lensVertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const lensFragment = `
precision highp float;
uniform sampler2D sheets;
uniform sampler2D mask;
uniform vec2 cell;
uniform sampler2D wake;
uniform float stirred;
uniform vec2 nose;
uniform vec2 size;
uniform vec2 centre;
uniform vec2 ring;
uniform float appear;
uniform float prism;
uniform float edges;
uniform vec3 dFlare;
uniform vec3 dPrism;
uniform vec3 dBend;
uniform vec3 dTunnel;
uniform vec2 warp;
uniform vec3 paper;
// the long rays, drawn at half the frame's size this frame (whether there are any)
uniform sampler2D halfRays;
uniform float halfOn;
// what darkens the frame, and how much (the seventh screen's scrim)
uniform vec4 dim;
uniform float pixel;
varying vec2 vUv;

vec4 tap(vec2 p) {
  vec2 uv = p / size;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0);
  return texture2D(sheets, uv);
}

// red at 0, through green, to blue at 1
vec3 spectrum(float t) {
  vec3 c = clamp(abs(mod(t * 4.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  return mix(vec3(1.0), c, 0.85);
}

float ease(float x) {
  x = clamp(x, 0.0, 1.0);
  return x * x * (3.0 - 2.0 * x);
}

// whether no sheet is anywhere along the stretch of reach pixels through p: the sum of looksOver in mask.ts
bool bare(vec2 p, vec2 dir, float reach) {
  float span = reach + 4.0;
  float steps = max(1.0, ceil(span / 32.0));
  if (steps + 1.0 > 9.0) return false;
  for (int k = 0; k < 9; k++) {
    if (float(k) > steps) break;
    if (texture2D(mask, (p + dir * span * (float(k) / steps - 0.5)) * cell).r > 0.0) return false;
  }
  return true;
}

// the sheets at p, drawn out along dir over a length of reach pixels, each colour from its own place on it
vec4 rays(vec2 p, vec2 dir, float reach, out vec3 cover) {
  vec3 colour = vec3(0.0);
  cover = vec3(0.0);
  if (reach < 0.75 * pixel) {
    vec4 c = tap(p);
    cover = vec3(c.a);
    return c;
  }
  // nothing to draw out: the same as every tap finding nothing, without the taps
  if (bare(p, dir, reach)) return vec4(0.0);
  vec3 weights = vec3(0.0);
  // each pixel starts its taps at a place of its own: the steps between them show as grain, not as bands
#ifdef HALF
  // (at half size, stretched over two pixels, the even grain below shows as a weave: a grain with no pattern instead,
  // and twice the taps, so it is as fine)
  uvec2 h = uvec2(gl_FragCoord.xy) * uvec2(1597334677u, 3812015801u);
  float grain = float((h.x ^ h.y) * 1597334677u) / 4294967296.0;
  const int most = 32;
  float apart = 1.5;
#else
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  const int most = ${Cp};
  float apart = 3.0;
#endif
  // a short ray takes fewer taps: no two closer than a few pixels
  float taps = clamp(ceil(reach / (apart * pixel)), 4.0, float(most));
  for (int i = 0; i < most; i++) {
    if (float(i) >= taps) break;
    float t = (float(i) + grain) / taps;
    vec4 c = tap(p + dir * reach * (t - 0.5));
    vec3 k = spectrum(t);
    colour += c.rgb * k;
    cover += c.a * k;
    weights += k;
  }
  cover /= weights;
  return vec4(colour / weights, 1.0);
}

void main() {
  // the seventh screen's distortions, as the app's (story/distortion.ts, sourceOf, line for line): where this pixel takes
  // its colour from — across its lane for a flare (the lane going left to right), then bent outwards, then inwards
  vec2 q = vUv;
  float aspect = size.x / size.y;
  // the ninth screen's warp (story/devices.ts, warpSource, line for line): a point at radius r from the middle is seen
  // at r / √(1 + k²r²), z times nearer, so all round the middle is drawn out into rays (how far into them: rayed)
  float rayed = 0.0;
  float warped = 0.0;
  if (warp.x > 0.0 || warp.y != 1.0) {
    vec2 b = (q - 0.5) * vec2(aspect, 1.0);
    float r = length(b);
    float kr = warp.x * r;
    float len = r / sqrt(1.0 + kr * kr) / warp.y;
    rayed = kr * kr / (1.0 + kr * kr);
    warped = len;
    q = 0.5 + (r > 0.0 ? b / r * len : vec2(0.0)) / vec2(aspect, 1.0);
  }
  vec2 m = q - 0.5;
  float corner = (aspect * aspect + 1.0) / 4.0;
  float lane = 0.0;
  if (dFlare.x > 0.0) {
    lane = ease((abs(2.0 * q.x - 1.0) - (1.0 - dFlare.y)) / max(dFlare.y, 1e-4));
    q.y = 0.5 + (q.y - 0.5) / (1.0 + dFlare.x * lane);
  }
  if (dBend.x > 0.0) {
    vec2 b = q - 0.5;
    vec2 s = vec2(b.x * aspect, b.y);
    q = 0.5 + b * (1.0 + dBend.x * dot(s, s)) / (1.0 + dBend.x * corner);
  }
  if (dTunnel.x > 0.0) {
    vec2 b = q - 0.5;
    vec2 s = vec2(b.x * aspect, b.y);
    float inner = min(aspect, 1.0) * min(aspect, 1.0) / 4.0;
    float back = 1.0 + dTunnel.x * corner;
    q = 0.5 + b * (back / sqrt(1.0 + (back * back - 1.0) / inner * dot(s, s)));
  }
  // and how far it is drawn out: from the middle for a prism and a bend, across the lane for a flare
  float rim = max(abs(2.0 * m.x), abs(2.0 * m.y));
  float outward = size.x * (
    dPrism.z * ease((rim - (1.0 - dPrism.y)) / max(dPrism.y, 1e-4)) +
    dBend.z * ease((rim - (1.0 - dBend.y)) / max(dBend.y, 1e-4)) +
    dTunnel.z * ease((rim - (1.0 - dTunnel.y)) / max(dTunnel.y, 1e-4))
  );
  float across = size.x * dFlare.z * lane;
  // (the warp's rays as the film draws them: along the radius, as long as the stretch is far out, the colours parting)
  outward += size.y * ${Tp.toFixed(3)} * rayed * warped;

  vec2 p = q * size;
  vec2 c = p - centre;
  float dist = length(c);
  vec2 dir = dist > 0.0 ? c / dist : vec2(0.0);
  float shorter = min(size.x, size.y);

  // the lens over the whole frame: everything is seen larger, most in the middle
  float far0 = dist / shorter;
  float pull = ${xp.lens.toFixed(3)} * appear * exp(-far0 * far0 / ${(2 * xp.spread ** 2).toFixed(4)});
  // the pointer's wake, where there is one: its flow in the page's pixels a second, and how it curls
  vec2 flow = vec2(0.0);
  float curl = 0.0;
  if (stirred > 0.5) {
    vec4 w = texture2D(wake, vUv);
    flow = w.xy;
    curl = w.z;
  }
  float speed = length(flow);
  vec2 seenAt = c * (1.0 - pull) - flow * ${xp.wakeShift.toFixed(4)} * pixel;
  float d = length(seenAt);

  // drawn out into rays where the sheets come out, and again towards the frame's edges; clean between
  float x = (d - ring.x) / ring.y;
  float near = prism * exp(-pow((x + 1.0) / 0.6, 2.0));
  vec2 e = abs(2.0 * vUv - 1.0);
  float far = edges * ease((max(e.x, e.y) - ${(1 - xp.edge).toFixed(3)}) / ${xp.edge.toFixed(3)});
  float reach =
    ring.y * near * ${(xp.nearSmear + xp.nearSplit).toFixed(3)} +
    shorter * far * ${(xp.farSmear + xp.farSplit).toFixed(3)};
  // the wake draws the scene out along its own way: the two stretches are laid end to end, never against each other
  vec2 stretch = dir * (reach + outward) + vec2(0.0, m.y < 0.0 ? -across : across);
  if (speed > 1.0) {
    vec2 way = flow / speed;
    float drawn = min(speed * ${xp.wakeRays.toFixed(4)}, shorter / pixel * ${xp.wakeMost.toFixed(4)}) * pixel;
    stretch += (dot(way, dir) < 0.0 ? -way : way) * drawn;
  }
  float drawnOut = length(stretch);
  vec2 way = drawnOut > 0.0 ? stretch / drawnOut : dir;
  // the light in the ring's hole falls on the sheets alone: they come out of white, and the page stays the page
  float light = appear * exp(-pow(d / max(0.8 * (ring.x - ring.y), 1.0), 2.0));
#ifdef HALF
  // (the long rays alone, at half the frame's size: the frame's own pass takes them from here)
  if (drawnOut < ${(wp[0] / 2).toFixed(1)} * pixel) {
    gl_FragColor = vec4(paper, 1.0);
    return;
  }
  vec3 cover;
  vec4 seen = rays(centre + seenAt, way, drawnOut, cover);
  gl_FragColor = vec4(paper * (1.0 - cover) + mix(seen.rgb, cover, light), 1.0);
#else
  float drawnFar = halfOn * smoothstep(${wp[0].toFixed(1)} * pixel, ${wp[1].toFixed(1)} * pixel, drawnOut);
  vec3 colour = vec3(0.0);
  if (drawnFar < 1.0) {
    vec3 cover;
    vec4 seen = rays(centre + seenAt, way, drawnOut, cover);
    colour = paper * (1.0 - cover) + mix(seen.rgb, cover, light);
  }
  if (drawnFar > 0.0) colour = mix(colour, texture2D(halfRays, vUv).rgb, drawnFar);
  colour *= 1.0 + ${xp.wakeGlint.toFixed(4)} * clamp(curl / 500.0, -1.0, 1.0);
  if (speed > 1.0) {
    // the flow read a little ahead and a little behind: where it rises or falls the three colours part
    vec2 apart = flow / speed * ${xp.noseApart.toFixed(1)} * pixel / size;
    vec3 parted = vec3(length(texture2D(wake, vUv + apart).xy), speed, length(texture2D(wake, vUv - apart).xy));
    vec2 round = (vUv * size - nose) / (${xp.noseRound.toFixed(3)} * shorter);
    colour +=
      ${xp.noseSplit.toFixed(3)} * exp(-dot(round, round)) * (parted - dot(parted, vec3(1.0 / 3.0))) / ${hp.toFixed(1)};
  }

  colour = mix(colour, dim.rgb, dim.a);
  // a few steps of grey over a wide round show as rings without grain
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 17.0, vec2(0.06711056, 0.00583715))));
  gl_FragColor = vec4(colour + (noise - 0.5) / 255.0, 1.0);
#endif
}
`;

const kp = `
uniform sampler2D seen;
varying vec2 vUv;
void main() {
  gl_FragColor = texture2D(seen, vUv);
}
`;

// Composite the depth mask and half-resolution lens pass over the paper.
function createLens() {
  let e = {
      sheets: {
        value: emptyTexture
      },
      mask: {
        value: emptyTexture
      },
      cell: {
        value: new Vector2(1, 1)
      },
      wake: {
        value: emptyTexture
      },
      stirred: {
        value: 0
      },
      nose: {
        value: new Vector2()
      },
      size: {
        value: new Vector2(1, 1)
      },
      centre: {
        value: new Vector2()
      },
      ring: {
        value: new Vector2(150, 55)
      },
      appear: {
        value: 0
      },
      prism: {
        value: 0
      },
      edges: {
        value: 1
      },
      dFlare: {
        value: new Vector3()
      },
      dPrism: {
        value: new Vector3()
      },
      dBend: {
        value: new Vector3()
      },
      dTunnel: {
        value: new Vector3()
      },
      warp: {
        value: new Vector2(0, 1)
      },
      paper: {
        value: new Vector3(245 / 255, 245 / 255, 247 / 255)
      },
      dim: {
        value: new Vector4(0, 0, 0, 0)
      },
      halfRays: {
        value: emptyTexture
      },
      halfOn: {
        value: 0
      },
      pixel: {
        value: 1
      }
    },
    t = t => new ShaderMaterial({
      uniforms: e,
      defines: t,
      vertexShader: lensVertex,
      fragmentShader: lensFragment,
      depthTest: false,
      depthWrite: false
    }),
    n = t({}),
    r = t({
      HALF: 1
    }),
    i = new ShaderMaterial({
      uniforms: {
        seen: {
          value: emptyTexture
        }
      },
      vertexShader: lensVertex,
      fragmentShader: kp,
      depthTest: false,
      depthWrite: false,
      blending: 5,
      blendSrc: 201,
      blendDst: 205
    }),
    a = null,
    o = new Mesh(new PlaneGeometry(2, 2), n);
  o.frustumCulled = false;
  let s = new Scene();
  s.add(o);
  let c = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    l = createMask(),
    u = e.paper.value,
    d = e => {
      e.setRenderTarget(null);
      let t = e.state.buffers.color;
      t.setClear(u.x, u.y, u.z, 1, true);
      e.clear();
      t.setClear(0, 0, 0, 0, true);
    };
  return {
    ground: d,
    over(e, t, r) {
      d(e);
      i.uniforms.seen.value = t;
      o.material = i;
      let a = e.getPixelRatio();
      if (r) {
        e.setScissor(r.x / a, r.y / a, r.width / a, r.height / a);
        e.setScissorTest(true);
      }
      e.render(s, c);
      e.setScissorTest(false);
      o.material = n;
    },
    draw(t, i, u, d, f) {
      let p = e,
        m = l.of(t, i, u.width, u.height);
      p.mask.value = m.texture;
      p.cell.value.set(1 / (m.width * 32), 1 / (m.height * 32));
      p.sheets.value = i;
      p.wake.value = d ?? emptyTexture;
      p.stirred.value = +!!d;
      p.nose.value.set(...f);
      p.size.value.set(u.width, u.height);
      p.centre.value.set(...(u.centre ?? [u.width / 2, u.height / 2]));
      p.ring.value.set(u.R, u.a);
      p.pixel.value = u.pixel;
      p.appear.value = u.appear;
      p.prism.value = u.prism;
      p.edges.value = u.edges;
      let h = u.distort;
      p.dFlare.value.set(...(h?.flare ?? [0, 0, 0]));
      p.dPrism.value.set(...(h?.prism ?? [0, 0, 0]));
      p.dBend.value.set(...(h?.bend ?? [0, 0, 0]));
      p.dTunnel.value.set(...(h?.tunnel ?? [0, 0, 0]));
      p.warp.value.set(u.warp?.k ?? 0, u.warp?.z ?? 1);
      p.dim.value.set(...(u.dim ?? [0, 0, 0, 0]));
      let g = u.prism > 0 || u.edges > 0 || (u.warp?.k ?? 0) > 0 || !!d || Object.values(h ?? {}).some(([e,, t]) => e > 0 && t > 0);
      p.halfOn.value = +!!g;
      if (g) {
        let [e, n] = [Math.ceil(u.width / 2), Math.ceil(u.height / 2)];
        if (!a || a.width !== e || a.height !== n) {
          a?.dispose();
          a = new WebGLRenderTarget(e, n, {
            type: HalfFloatType,
            depthBuffer: false
          });
        }
        o.material = r;
        t.setRenderTarget(a);
        t.render(s, c);
        p.halfRays.value = a.texture;
      }
      o.material = n;
      t.setRenderTarget(null);
      t.render(s, c);
    },
    dispose() {
      l.dispose();
      a?.dispose();
      o.geometry.dispose();
      n.dispose();
      r.dispose();
      i.dispose();
    }
  };
}

const idlePointer = {
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  active: false
};

const Mp = 1950;

const Np = 4.4;

const Pp = 4.8;

const Fp = 2e3;

function pointerForce(e, t, n) {
  if (!n.active) return {
    fx: 0,
    fy: 0,
    w: 0
  };
  let r = e.x - n.x,
    i = e.y - n.y,
    a = Math.hypot(r, i);
  if (a >= t) return {
    fx: 0,
    fy: 0,
    w: 0
  };
  let o = (1 - (a / t) ** 2) ** 2,
    s = Math.hypot(n.vx, n.vy),
    c = Math.min(s, Fp),
    l = a > .001 ? r / a : s > 0 ? n.vx / s : 0,
    u = a > .001 ? i / a : s > 0 ? n.vy / s : 0,
    d = s > 0 ? c / s * Pp : 0;
  return {
    fx: o * (l * (Mp + Np * c) + n.vx * d),
    fy: o * (u * (Mp + Np * c) + n.vy * d),
    w: o
  };
}

const Lp = .08;

const Rp = .35;

const zp = 1.45;

const Bp = (e, t) => Lp + .92 * smoothStep(Rp * t, zp * t, e);

const Vp = 2 * Math.PI / 1.15;

const Hp = .56;

function spring(e, t, n, r = Vp, i = Hp) {
  let a = (e.v + (t - r * r * e.x) * n) / (1 + 2 * i * r * n);
  return {
    x: e.x + a * n,
    v: clamp(a, -1e5, 1e5)
  };
}

function Wp(e, t, n) {
  let r = n * (Math.PI - releaseAngle);
  if (e < 0) return {
    rho: t - n,
    z: e,
    along: 0,
    up: 1
  };
  let i = Math.PI - Math.min(e, r) / n,
    a = Math.max(0, e - r),
    o = Math.sin(i),
    s = -Math.cos(i);
  return {
    rho: t + n * Math.cos(i) + a * o,
    z: n * Math.sin(i) + a * s,
    along: o,
    up: s
  };
}

const frameScale = e => clamp(Math.min(e.width, e.height) / 900, .55, 1.15);

const lensSize = e => {
  let t = Math.min(e.width, e.height);
  return {
    R: clamp(.312 * t, 110, 350),
    a: clamp(.11 * t, 39, 125)
  };
};

const qp = (e, t) => Math.min(t.width / 2 / Math.max(1e-9, Math.abs(Math.cos(e))), t.height / 2 / Math.max(1e-9, Math.abs(Math.sin(e))));

const Jp = (e, t) => 325 * frameScale(t) * e * .8;

const Yp = e => Math.hypot(e.width, e.height) / 2 + Jp(scaleRange[1], e);

const curveScale = (1 + offset) ** exponent - offset ** exponent;

const Zp = e => ((e + offset) ** exponent - offset ** exponent) / curveScale;

const Qp = e => (e * curveScale + offset ** exponent) ** (1 / exponent) - offset;

const $p = e => e - 2 * (1 - Math.exp(-e / 2));

const em = e => {
  let t = 0,
    n = e + 2;
  for (let r = 0; r < 48; r++) {
    let r = (t + n) / 2;
    if ($p(r) < e) {
      t = r;
    } else {
      n = r;
    }
  }
  return (t + n) / 2;
};

const tm = e => cameraDistance - cameraDistance / initialZoom - e;

const nm = e => cameraDistance / (cameraDistance - e);

function createRail(e, t, n) {
  let r = seededRandom(Math.imul(e + 1, 2654435761)),
    i = e * goldenAngle + (r() * 2 - 1) * .1,
    a = lerp(scaleRange[0], scaleRange[1], r()),
    o = Math.cos(i),
    s = Math.sin(i),
    c = 325 * frameScale(t),
    l = (n >= 1 ? c / n : c) / 2,
    u = lensSize(t),
    d = u.R / initialZoom,
    f = u.a / initialZoom,
    p = -l - .1 * f,
    m = f * (Math.PI - releaseAngle) + l,
    h = Wp(m, d, f),
    g = tm(f) + h.z,
    _ = Math.PI / 2 - i,
    v = multiplyQuaternions(rotationVector([s * (Math.PI / 2 - releaseAngle), o * (Math.PI / 2 - releaseAngle), 0]), fromEuler(0, 0, _)),
    y = qp(i, t) + Jp(a, t),
    b = Yp(t),
    x = initialZoom * (m - p);
  return {
    n: e,
    angle: i,
    cos: o,
    sin: s,
    roll: _,
    half: l,
    near: a,
    R: d,
    a: f,
    from: p,
    off: m,
    leaves: v,
    rho: h.rho,
    z: g,
    exit: y,
    freeAt: em(10 * Qp(x / b)),
    life: em(10 * Qp((x + y - h.rho * nm(g)) / b)),
    reach: b
  };
}

const im = (e, t, n, r, i) => {
  let a = i * i,
    o = a * i;
  return (2 * o - 3 * a + 1) * e + (o - 2 * a + i) * t + (3 * a - 2 * o) * n + (o - a) * r;
};

const am = .4;

function om(e, t) {
  let n = e.reach * Zp($p(clamp(t, 0, e.life)) / 10),
    r = initialZoom * (e.off - e.from),
    i,
    a,
    o = e.from + n / initialZoom,
    s = t < e.freeAt,
    c = s ? 0 : smoothStep(e.freeAt, e.freeAt + am, t);
  if (s) {
    let t = Wp(o, e.R, e.a);
    i = t.rho;
    a = tm(e.a) + t.z;
  } else {
    let t = e.exit - e.rho * nm(e.z),
      o = clamp((n - r) / t, 0, 1),
      s = e.exit / e.near,
      c = cameraDistance - cameraDistance / e.near,
      l = Math.hypot(s - e.rho, c - e.z);
    i = im(e.rho, Math.sin(releaseAngle) * l, s, s - e.rho, o);
    a = im(e.z, -Math.cos(releaseAngle) * l, c, c - e.z, o);
  }
  let l = nm(a),
    u = i * l;
  return {
    r: u,
    s: o,
    wrapped: s,
    toward: c,
    m: l,
    x: u * e.cos,
    y: u * e.sin
  };
}

function sm(e, t, n) {
  return n <= 0 ? Math.min(e, t) : e <= t - n ? e : e >= t + n ? t : t - (t + n - e) ** 2 / (4 * n);
}

const mm = e => Math.atan2(Math.sin(2 * e), Math.cos(2 * e)) / 2;

const hm = e => Math.atan2(Math.sin(e), Math.cos(e));

const _m = 28;

const depthRange = {
  near: 10,
  far: cameraDistance * 40
};

const paperVertex = `
uniform vec3 ring;
// its middle, its turn; its shape (width, height) and how much of its picture is cut away; its bend, the line it
// bends along, its wave and where its wave is; its lens (zoom, shift) and its size; on the tube: how far its own pose
// it is, how far along the way over the ring, its roll, its size there (none: not on the tube), the way it goes and
// how far it is pushed; its corner, cut, haze and how much of it shows; its drum; the drum's shade, its slot of the
// depth, how near and how far it can be; its picture's layer
attribute vec3 iAt;
attribute vec4 iQ;
attribute vec4 iShape;
attribute vec4 iPaper;
attribute vec4 iLens;
attribute vec4 iTube;
attribute vec4 iWay;
attribute vec4 iLook;
attribute vec4 iDrum;
attribute vec4 iMore;
attribute float iLayer;
uniform float slots;
varying vec2 vUv;
varying vec3 vNormal;
// how much of it shows (on the tube), how much its drum darkens it, and its depth
varying vec3 vLit;
// how much of its picture is cut away (x, y), its corner and its width over its height; its cut, its haze, how much of
// it shows and its picture's layer
flat varying vec4 vCut;
flat varying vec4 vLook;

vec3 turned(vec4 q, vec3 v) {
  return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

// where a lane flat as far as drum.y each way, then over a drum of radius drum.z away from the lens, has a point a from
// its middle: how far up, how far away, how far turned (a quarter round at most: edge on, and all past it there too)
vec3 laneAt(float a, vec4 drum) {
  float over = abs(a) - drum.y;
  if (over <= 0.0) return vec3(a, 0.0, 0.0);
  float turn = min(over / drum.z, 1.5707963);
  return vec3(sign(a) * (drum.y + drum.z * sin(turn)), -drum.z * (1.0 - cos(turn)), sign(a) * turn);
}

void main() {
  vUv = uv;
  vCut = vec4(iShape.zw, iLook.x, iShape.x / iShape.y);
  vLook = vec4(iLook.yzw, iLayer);
  vec2 dims = iShape.xy;
  float bend = iPaper.x;
  float axis = iPaper.y;
  float flutter = iPaper.z;
  float size = iLens.w;
  vec4 drum = iDrum;
  // the quad is a unit square: a card is drawn as large as its shape
  vec2 drawn = position.xy * dims;
  float c = cos(axis);
  float s = sin(axis);
  float across = drawn.x * c + drawn.y * s;
  float length = -drawn.x * s + drawn.y * c;
  float bent = across;
  float z = 0.0;
  float tilt = 0.0;
  if (abs(bend) > 1e-4) {
    float r = dims.x / bend;
    tilt = across / r;
    bent = r * sin(tilt);
    z = r * (1.0 - cos(tilt));
  }
  // half a wave along its longer side: it sways, never folds into an S
  float k = 3.14159265 / max(dims.x, dims.y);
  float wave = length * k + iPaper.w;
  z += flutter * sin(wave);
  vec3 lie = normalize(vec3(-sin(tilt), -flutter * k * cos(wave), cos(tilt)));
  vec3 local = vec3(bent * c - length * s, bent * s + length * c, z);
  // on a lane over drums the card bends over its drum point by point, from its middle (drum.x), in its own frame turned
  // as its middle is, and darkens as it turns; as much of it as drum.w says
  float darker = 0.0;
  if (drum.w > 0.0) {
    vec3 m = laneAt(drum.x, drum);
    vec3 p = laneAt(drum.x + drawn.y, drum);
    float up = p.x - m.x;
    float back = p.y - m.y;
    vec3 rolled = vec3(drawn.x, up * cos(m.z) - back * sin(m.z), up * sin(m.z) + back * cos(m.z));
    local = mix(local, rolled, drum.w);
    darker = drum.w * iMore.x * min(1.0, 1.0 - cos(p.z));
  }
  vec3 world = iAt + turned(iQ, local * size);
  vec3 normal = normalize(turned(iQ, vec3(lie.x * c - lie.y * s, lie.x * s + lie.y * c, lie.z)));
  float shown = 1.0;
  if (iTube.w > 0.0) {
    float toward = iTube.x;
    vec2 heading = iWay.xy;
    float rc = cos(iTube.z);
    float rs = sin(iTube.z);
    vec2 d = vec2(drawn.x * rc - drawn.y * rs, drawn.x * rs + drawn.y * rc) * iTube.w;
    vec2 side = vec2(-heading.y, heading.x);
    float at = iTube.y + dot(d, heading);
    float top = ring.y * 1.5707963;
    float off = ring.y * ${(Math.PI - releaseAngle).toFixed(6)};
    float rho = ring.x - ring.y;
    float h = at;
    vec2 goes = vec2(0.0, 1.0);
    if (at >= 0.0) {
      float t = 3.14159265 - min(at, off) / ring.y;
      float past = max(0.0, at - off);
      goes = vec2(sin(t), -cos(t));
      rho = ring.x + ring.y * cos(t) + past * goes.x;
      h = ring.y * sin(t) + past * goes.y;
    }
    vec3 tube = vec3(heading * rho + side * dot(d, side) + iWay.zw, ring.z - ring.y + h);
    // nothing of it shows in the hole: it comes to be seen as it rounds the tube's inner side
    world = mix(tube, world, toward);
    normal = normalize(mix(vec3(heading * -goes.y, goes.x), normal, toward));
    shown = mix(smoothstep(0.0, 0.42 * top, at), 1.0, toward);
  }
  vNormal = mat3(viewMatrix) * normal;
  gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
  // Each card lies on a depth of its own, the later nearer than any before it, so it is drawn whole over them however
  // they cross; within it, each point as far as it is between the nearest and the farthest any of it can be (its
  // depths), so a card that curls over itself still hides itself right, finer than the lens's own depth (plan 73). (It
  // goes with the distance as a line does, so it is told point by point as exactly as the distance.)
  float far = clamp((gl_Position.w - iMore.z) / (iMore.w - iMore.z), 0.0, 1.0);
  vLit = vec3(shown, darker, (slots - 1.0 - iMore.y + 0.999 * far) / slots);
  gl_Position.xy = gl_Position.xy * iLens.x + iLens.yz * gl_Position.w;
}
`;

const paperFragment = `
precision highp sampler2DArray;
// (a run of cards whose pictures lie on the layers is drawn by one way of this shader, any other by another: no card
// samples two textures to keep one)
#ifdef LAYERED
uniform sampler2DArray layers;
#else
uniform sampler2D one;
#endif
uniform float shade;
uniform vec4 box;
uniform float boxRound;
uniform vec4 frame;
uniform vec3 ground;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vLit;
flat varying vec4 vCut;
flat varying vec4 vLook;

void main() {
  if (vLit.x < 0.003) discard;
  float corner = vCut.z;
  float clip = vLook.x;
  vec2 uv = vUv;
  vec3 n = normalize(vNormal);
  // turned over, the sheet shows the same picture the right way round
  if (!gl_FrontFacing) {
    uv.x = 1.0 - uv.x;
    n = -n;
  }
  // the picture cut to fill a card of a shape of its own, about its middle: its layer, or a texture of its own
  vec2 at = 0.5 + (uv - 0.5) * vCut.xy;
#ifdef LAYERED
  vec4 col = texture(layers, vec3(at, vLook.w));
#else
  vec4 col = texture2D(one, at);
#endif
  // how many pixels in from its edge this is, round its corners where they are rounded (a share of its width)
  vec2 px = max(fwidth(vUv), vec2(1e-6));
  vec2 halfSize = 0.5 / px;
  float r = 0.5 * corner * (1.0 / px.x + vCut.w / px.y);
  vec2 q = abs(vUv - 0.5) / px - (halfSize - r);
  float inside = r - length(max(q, 0.0)) - min(max(q.x, q.y), 0.0);
  // a hair of shade along the edge: a white poster still has a shape on a ground nearly as white
  col.rgb *= 1.0 - 0.14 * (1.0 - smoothstep(0.0, 1.4, inside));
  // lit from the upper left, in front: full face on, darker as it turns away
  float lit = dot(n, normalize(vec3(-0.35, 0.5, 0.8)));
  float dim = 1.0 - shade * (1.0 - smoothstep(-0.1, 0.8, lit));
  // the wall's frame cuts it: the frame that closes in, or the wall's own
  float keep = 1.0;
  if (clip > 0.0) {
    vec4 b = clip > 1.0 ? frame : box;
    vec2 f = gl_FragCoord.xy;
    float br = clip > 1.0 ? 0.0 : boxRound;
    if (br > 0.0) {
      vec2 o = abs(f - 0.5 * (b.xy + b.zw)) - (0.5 * (b.zw - b.xy) - br);
      keep = clamp(br - length(max(o, 0.0)) - min(max(o.x, o.y), 0.0) + 0.5, 0.0, 1.0);
    } else
      keep = clamp(f.x - b.x + 0.5, 0.0, 1.0) * clamp(b.z - f.x + 0.5, 0.0, 1.0) *
        clamp(f.y - b.y + 0.5, 0.0, 1.0) * clamp(b.w - f.y + 0.5, 0.0, 1.0);
  }
  // the edge is softened here, over its last pixel: cheaper by far than drawing every pixel four times over
  float a = vLit.x * clamp(inside, 0.0, 1.0) * keep * vLook.z;
  // what does not show leaves no depth behind, or it would hide the rest of the card drawn after it
  if (a < 0.004) discard;
  gl_FragDepthEXT = vLit.z;
  gl_FragColor = vec4(mix(col.rgb * dim * (1.0 - vLit.y), ground, vLook.y), a);
}
`;

const xm = {
  least: .5,
  follows: .08
};

function Sm(e, t, n, r) {
  let i = Math.PI / Math.max(n, r),
    a = Math.abs(e) / n + Math.abs(t) * i * i,
    o = 1 / (xm.least * n);
  if (a <= o / 2) return [e, t];
  let s = sm(a, o, o / 2) / a;
  return [e * s, t * s];
}

function Cm(e, t, n) {
  if (!e || n <= 0) return t;
  let r = 1 - Math.exp(-Math.min(n, .1) / xm.follows);
  return {
    bend: e.bend + (t.bend - e.bend) * r,
    flutter: e.flutter + (t.flutter - e.flutter) * r,
    axis: e.axis + mm(t.axis - e.axis) * r,
    phase: e.phase + hm(t.phase - e.phase) * r
  };
}

function wm(e, t, n, r, i) {
  let a = Math.hypot(t, n) / 2,
    o = e.size * (a + Math.abs(r)),
    [s, c] = [e.at[2] - o, e.at[2] + o],
    {
      tube: l
    } = e;
  if (l) {
    let e = i.a / initialZoom,
      t = cameraDistance - cameraDistance / initialZoom - e,
      n = e + Math.abs(l.along) + l.size * a;
    [s, c] = [Math.min(s, t - n), Math.max(c, t + n)];
  }
  let u = e => Math.min(depthRange.far, Math.max(depthRange.near, e)),
    d = u(cameraDistance - c);
  return [d, Math.max(d + .001, u(cameraDistance - s))];
}

// Pack equal-sized posters into one texture array for instanced rendering.
async function createLayers(e, t = async () => {}) {
  let n = e => e.texture.image,
    r = n(e[0]);
  if (!r?.width || !r.height || typeof document > `u`) return null;
  let [i, a] = [r.width, r.height],
    o = e.flatMap((e, t) => {
      let r = n(e);
      return r?.width === i && r.height === a ? [t] : [];
    }),
    s = document.createElement(`canvas`);
  [s.width, s.height] = [i, a];
  let c = s.getContext(`2d`, {
      willReadFrequently: true
    }),
    l = i * 4,
    u = new Uint8Array(i * a * 4 * o.length);
  for (let [n, r] of o.entries()) {
    if (n) {
      await t();
    }
    c.clearRect(0, 0, i, a);
    c.drawImage(e[r].texture.image, 0, 0);
    let o = c.getImageData(0, 0, i, a).data;
    for (let e = 0; e < a; e++) u.set(o.subarray((a - 1 - e) * l, (a - e) * l), (n * a + e) * l);
  }
  let d = new DataArrayTexture(u, i, a, o.length);
  d.colorSpace = ``;
  d.magFilter = LinearFilter;
  d.minFilter = LinearMipmapLinearFilter;
  d.generateMipmaps = true;
  d.anisotropy = e[0].texture.anisotropy;
  d.needsUpdate = true;
  d.onUpdate = () => {
    d.image.data = null;
  };
  return {
    texture: d,
    layer: new Map(o.map((e, t) => [e, t]))
  };
}

const attributes = {
  iAt: 3,
  iQ: 4,
  iShape: 4,
  iPaper: 4,
  iLens: 4,
  iTube: 4,
  iWay: 4,
  iLook: 4,
  iDrum: 4,
  iMore: 4,
  iLayer: 1
};

function createPosters(e, t, n = null) {
  let r = new Scene(),
    i = new PlaneGeometry(1, 1, _m, _m),
    a = {
      ring: {
        value: new Vector3()
      },
      shade: {
        value: .3
      },
      box: {
        value: new Vector4()
      },
      boxRound: {
        value: 0
      },
      frame: {
        value: new Vector4()
      },
      ground: {
        value: new Vector3(...t)
      },
      slots: {
        value: 1
      },
      layers: {
        value: n?.texture ?? null
      }
    },
    o = [],
    s = e => {
      let t = new InstancedBufferGeometry();
      t.index = i.index;
      t.setAttribute(`position`, i.getAttribute(`position`));
      t.setAttribute(`uv`, i.getAttribute(`uv`));
      let n = {};
      for (let [r, i] of Object.entries(attributes)) {
        n[r] = new Float32Array(e * i);
        let a = new InstancedBufferAttribute(n[r], i);
        a.setUsage(DynamicDrawUsage);
        t.setAttribute(r, a);
      }
      return {
        g: t,
        arrays: n
      };
    },
    c = (e, t) => {
      for (; o.length <= e;) {
        let {
            g: e,
            arrays: t
          } = s(64),
          n = e => new ShaderMaterial({
            uniforms: {
              ...a,
              one: {
                value: emptyTexture
              }
            },
            defines: e ? {
              LAYERED: 1
            } : {},
            vertexShader: paperVertex,
            fragmentShader: paperFragment,
            side: 2,
            transparent: true,
            forceSinglePass: true
          }),
          i = {
            layered: n(true),
            own: n(false)
          },
          c = new Mesh(e, i.layered);
        c.frustumCulled = false;
        r.add(c);
        o.push({
          mesh: c,
          materials: i,
          arrays: t,
          room: 64
        });
      }
      let n = o[e];
      if (t > n.room) {
        let e = Math.max(t, 2 * n.room);
        n.mesh.geometry.dispose();
        let {
          g: r,
          arrays: i
        } = s(e);
        n.mesh.geometry = r;
        n.arrays = i;
        n.room = e;
      }
      return n;
    },
    l = new Map();
  return {
    scene: r,
    update(t, r, i, s, u = 0) {
      let d = l;
      l = new Map();
      a.ring.value.set(r.R / initialZoom, r.a / initialZoom, cameraDistance - cameraDistance / initialZoom);
      a.box.value.set(...s.box);
      a.boxRound.value = s.round ?? 0;
      a.frame.value.set(...s.frame);
      a.slots.value = t.length;
      let f = e => n?.layer.has(e) ? -1 : e,
        p = -1,
        m = 0;
      for (let n = 0; n <= t.length; n++) if (!(n < t.length && n > m && f(t[n].picture) === f(t[m].picture)) && (n > m || n === t.length)) {
        if (n > m) {
          p++;
          let r = n - m,
            i = c(p, r),
            a = t[m].picture;
          i.mesh.material = f(a) < 0 ? i.materials.layered : i.materials.own;
          i.materials.own.uniforms.one.value = f(a) < 0 ? emptyTexture : e[a].texture;
          i.mesh.renderOrder = p;
          i.mesh.visible = true;
          i.mesh.geometry.instanceCount = r;
          for (let e = 0; e < r; e++) h(i.arrays, e, m + e);
          for (let e of Object.keys(attributes)) {
            let t = i.mesh.geometry.getAttribute(e);
            t.clearUpdateRanges();
            t.addUpdateRange(0, r * attributes[e]);
            t.needsUpdate = true;
          }
        }
        m = n;
      }
      for (let e = p + 1; e < o.length; e++) o[e].mesh.visible = false;
      function h(a, o, s) {
        let c = t[s],
          f = (e, ...t) => a[e].set(t, o * attributes[e]);
        f(`iAt`, ...c.at);
        f(`iQ`, ...c.q);
        let {
            aspect: p
          } = e[c.picture],
          [m, h] = p >= 1 ? [1, 1 / p] : [p, 1],
          [g, _] = c.shape ?? [m, h],
          v = g / _ > m / h;
        f(`iShape`, g, _, v ? 1 : g / _ / (m / h), v ? m / h / (g / _) : 1);
        let [y, b] = Sm(c.bend, c.flutter, g, _),
          x = Cm(d.get(c.key), {
            bend: y,
            flutter: b,
            axis: c.axis,
            phase: c.phase
          }, u);
        l.set(c.key, x);
        f(`iPaper`, x.bend, x.axis, x.flutter, x.phase);
        let S = c.lens ?? i;
        f(`iLens`, S.zoom, 2 * S.shift[0] / i.width, -2 * S.shift[1] / i.height, c.size);
        let {
          tube: C
        } = c;
        if (C) {
          f(`iTube`, C.toward, C.along, C.roll, C.size);
          f(`iWay`, Math.cos(C.heading), -Math.sin(C.heading), ...C.pushed);
        } else {
          f(`iTube`, 1, 0, 0, 0);
        }
        f(`iLook`, c.corner, c.clip > 1 ? 2 : +(c.clip > 0), c.haze, c.shows ?? 1);
        let {
          drum: w
        } = c;
        if (w && w.weight > 0) {
          f(`iDrum`, w.middle / c.size, w.flat / c.size, w.radius / c.size, w.weight);
        } else {
          f(`iDrum`, 0, 0, 1, 0);
        }
        f(`iMore`, w && w.weight > 0 ? w.shade : 0, s, ...wm(c, g, _, x.flutter, r));
        f(`iLayer`, n?.layer.get(c.picture) ?? 0);
      }
    },
    onLayers: e => !!n?.layer.has(e),
    async prepare(e, t, i) {
      if (n) {
        e.initTexture(n.texture);
      }
      let a = c(0, 1),
        [o, s, l] = [a.mesh.visible, a.mesh.material, a.mesh.geometry.instanceCount],
        u = [];
      for (let n of [a.materials.layered, a.materials.own]) {
        Object.assign(a.mesh, {
          material: n,
          visible: true
        });
        a.mesh.geometry.instanceCount = 0;
        let o = e.getRenderTarget();
        e.setRenderTarget(i);
        u.push(e.compileAsync(r, t));
        e.setRenderTarget(o);
      }
      Object.assign(a.mesh, {
        visible: o,
        material: s
      });
      a.mesh.geometry.instanceCount = l;
      await Promise.all(u);
    },
    dispose() {
      i.dispose();
      n?.texture.dispose();
      for (let e of o) {
        e.mesh.geometry.dispose();
        e.materials.layered.dispose();
        e.materials.own.dispose();
      }
    }
  };
}

const wakeVertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}
`;

const wakeFragment = `
precision highp float;
uniform sampler2D field;
uniform vec2 texel;
uniform vec2 frame;
uniform float dt;
uniform vec2 from;
uniform vec2 to;
uniform vec2 force;
uniform float radius;
uniform float take;
varying vec2 vUv;

vec2 at(vec2 uv) {
  return texture2D(field, uv).xy;
}

void main() {
  vec2 uv = vUv - at(vUv) * dt / frame;
  vec2 e = vec2(texel.x, 0.0);
  vec2 n = vec2(0.0, texel.y);
  vec2 c = at(uv);
  vec2 E = at(uv + e);
  vec2 W = at(uv - e);
  vec2 N = at(uv + n);
  vec2 S = at(uv - n);
  vec2 NE = at(uv + e + n);
  vec2 NW = at(uv - e + n);
  vec2 SE = at(uv + e - n);
  vec2 SW = at(uv - e - n);
  // the slope of how much it gathers: pushed down that slope it spreads to the sides and rolls up
  vec2 gathers = vec2(
    E.x - 2.0 * c.x + W.x + 0.25 * (NE.y - NW.y - SE.y + SW.y),
    N.y - 2.0 * c.y + S.y + 0.25 * (NE.x - NW.x - SE.x + SW.x)
  );
  c = (c + 0.2 * gathers) * exp(-dt / ${_p.toFixed(3)});

  vec2 p = vUv * frame;
  vec2 stroke = to - from;
  float along = clamp(dot(p - from, stroke) / max(dot(stroke, stroke), 1e-6), 0.0, 1.0);
  float d = length(p - from - stroke * along);
  c += (force - c) * take * exp(-d * d / (radius * radius)) * step(1e-3, dot(force, force));

  gl_FragColor = vec4(c, (E.y - W.y) - (N.x - S.x), 1.0);
}
`;

const Am = .05;

const jm = 22;

function createWake(e) {
  if (!(e.extensions.has(`EXT_color_buffer_float`) || e.extensions.has(`EXT_color_buffer_half_float`))) return null;
  let t = new ShaderMaterial({
      uniforms: {
        field: {
          value: emptyTexture
        },
        texel: {
          value: new Vector2()
        },
        frame: {
          value: new Vector2()
        },
        dt: {
          value: 0
        },
        from: {
          value: new Vector2()
        },
        to: {
          value: new Vector2()
        },
        force: {
          value: new Vector2()
        },
        radius: {
          value: 40
        },
        take: {
          value: 0
        }
      },
      vertexShader: wakeVertex,
      fragmentShader: wakeFragment,
      depthTest: false,
      depthWrite: false
    }),
    n = new Mesh(new PlaneGeometry(2, 2), t);
  n.frustumCulled = false;
  let r = new Scene();
  r.add(n);
  let i = new OrthographicCamera(-1, 1, 1, -1, 0, 1),
    a = createFlow(),
    o = null,
    s = false,
    c = [0, 0],
    l = (e, t) => new WebGLRenderTarget(e, t, {
      type: HalfFloatType,
      depthBuffer: false
    });
  return {
    get live() {
      return s;
    },
    get nose() {
      return c;
    },
    get texture() {
      return o[0].texture;
    },
    step(n, u, d) {
      let f = yp(d);
      if (!o || o[0].width !== f.width || o[0].height !== f.height) {
        o?.forEach(e => e.dispose());
        o = [l(f.width, f.height), l(f.width, f.height)];
        for (let t of o) {
          e.setRenderTarget(t);
          e.clear();
        }
      }
      let p = a.feed(n, u, d);
      s = p.live;
      if (u.active) {
        c = p.to;
      }
      if (!s) return;
      let m = t.uniforms;
      m.field.value = o[0].texture;
      m.texel.value.set(1 / f.width, 1 / f.height);
      m.frame.value.set(d.width, d.height);
      m.dt.value = n;
      m.from.value.set(...p.from);
      m.to.value.set(...p.to);
      m.force.value.set(...p.force);
      m.radius.value = Am * Math.min(d.width, d.height);
      m.take.value = 1 - Math.exp(-n * jm);
      e.setRenderTarget(o[1]);
      e.render(r, i);
      o = [o[1], o[0]];
    },
    dispose() {
      o?.forEach(e => e.dispose());
      n.geometry.dispose();
      t.dispose();
    }
  };
}

const Nm = 1e3;

const Pm = .22;

const Fm = 2.6;

const Im = 620;

function Lm(e) {
  let t = seededRandom(e),
    n = Array.from({
      length: 4
    }, () => {
      let e = t() * 2 - 1,
        n = t() * Math.PI * 2,
        r = [Math.sqrt(1 - e * e) * Math.cos(n), Math.sqrt(1 - e * e) * Math.sin(n), e],
        i = unitVector(cross(r, Math.abs(r[0]) < .9 ? [1, 0, 0] : [0, 1, 0])),
        a = 2 * Math.PI / Im * (.7 + .6 * t()),
        o = scaleVector(r, a),
        s = Pm * Nm / a;
      return {
        k: o,
        along: scaleVector(cross(o, i), s),
        swirl: scaleVector(i, Fm),
        phase: t() * Math.PI * 2,
        beat: (1 + Math.floor(t() * 3)) * (t() < .5 ? -1 : 1)
      };
    });
  return {
    flow: Nm,
    toWay: 1.6,
    gusts: .35,
    sway: [0, 0, 0, 0].map(() => t() * Math.PI * 2),
    modes: n
  };
}

function Rm(e, t) {
  let n = 2 * Math.PI * t;
  return 1 + e.gusts * (.6 * Math.sin(n + e.sway[0]) + .4 * Math.sin(2 * n + e.sway[1]));
}

function zm(e, t, n, r, i) {
  let a = 2 * Math.PI * r,
    o = e.flow * e.gusts * .25,
    s = -e.toWay * n[0] + o * Math.sin(a + e.sway[2]),
    c = -e.toWay * n[1] + o * .6 * Math.sin(2 * a + e.sway[3]),
    l = 0;
  for (let n of e.modes) {
    let e = Math.cos(dot(n.k, t) + n.phase + n.beat * a);
    s += e * n.along[0];
    c += e * n.along[1];
    l += e * n.along[2];
  }
  return [s * i, c * i, l * i];
}

function Bm(e, t, n, r) {
  let i = 2 * Math.PI * n,
    a = [0, 0, 0];
  for (let n of e.modes) {
    let e = Math.sin(dot(n.k, t) + n.phase + n.beat * i) * r;
    a[0] += e * n.swirl[0];
    a[1] += e * n.swirl[1];
    a[2] += e * n.swirl[2];
  }
  return a;
}

const Vm = 8;

const Hm = 480;

const Um = 4;

const Wm = .22;

const Gm = 1.3;

const Km = e => smoothStep(0, .14, e) * (.5 + .5 * (1 - smoothStep(.14, .7, e)));

const qm = 34;

function simulateFlight(e) {
  let t = new Float32Array(968),
    {
      air: n
    } = e,
    r = seededRandom(Math.imul(e.seed + 1, 2246822507)),
    i = (e = 1) => (r() * 2 - 1) * e,
    a = n.flow,
    o = 1 / Hm,
    s = unitVector([Wm * Math.cos(e.heading), -.22 * Math.sin(e.heading), 1]),
    c = [i(4e3), i(4e3), i(4e3)],
    l = [0, 0, 0],
    u = [0, 0, 0],
    d = [...e.from],
    f = [0, 0, 0];
  for (let r = 0; r <= Hm; r++) {
    let i = r * o,
      p = Km(i),
      m = e.t0 + i * e.span,
      h = [c[0] + l[0], c[1] + l[1], c[2] + .35 * a * i],
      g = zm(n, h, l, m, p),
      _ = rotateVector(d, [0, 0, 1]),
      v = [g[0] - u[0], g[1] - u[1], g[2] - u[2]],
      y = .35 * p * a * Rm(n, m),
      b = unitVector([s[0] * p, s[1] * p, s[2]]),
      x = [v[0] + y * b[0], v[1] + y * b[1], v[2] + y * b[2]];
    if (r % Um === 0) {
      let e = clamp(dot(x, _) / (.8 * a), -1, 1),
        n = clamp(Math.sqrt(dot(x, x)) / (.8 * a), 0, 1);
      t.set([l[0] * Gm, l[1] * Gm, ...d, e, n], r / Um * Vm);
    }
    if (r === Hm) break;
    let S = dot(v, _),
      C = [v[0] - S * _[0], v[1] - S * _[1], v[2] - S * _[2]],
      w = Math.sqrt(dot(C, C)),
      T = [0, 1, 2].map(e => 8 * S * Math.abs(S) / a * _[e] + .8 * w / a * C[e]),
      E = Bm(n, h, m, p),
      D = cross(_, b),
      O = qm * (dot(b, _) < 0 ? -1 : 1),
      k = rotateVector(d, [0, 1, 0]),
      A = Math.atan2(-k[0], k[1]) - e.roll,
      j = -68 * Math.sin(Math.atan2(Math.sin(A), Math.cos(A)) / 2),
      M = [0, 1, 2].map(e => O * D[e] + (e === 2 ? j : 0) + 3 * (E[e] - f[e]) - f[e]);
    u = [u[0] + T[0] * o, u[1] + T[1] * o, u[2] + T[2] * o];
    l = [l[0] + u[0] * o, l[1] + u[1] * o, 0];
    f = [f[0] + M[0] * o, f[1] + M[1] * o, f[2] + M[2] * o];
    let N = multiplyQuaternions([f[0], f[1], f[2], 0], d);
    d = normalizeQuaternion([d[0] + .5 * o * N[0], d[1] + .5 * o * N[1], d[2] + .5 * o * N[2], d[3] + .5 * o * N[3]]);
  }
  return t;
}

function flightAt(e, t) {
  let n = clamp(t, 0, 1) * 120,
    r = Math.min(120, Math.floor(n)),
    i = n - r,
    a = t => {
      let n = t * Vm;
      return {
        slip: [e[n], e[n + 1]],
        q: [e[n + 2], e[n + 3], e[n + 4], e[n + 5]],
        press: e[n + 6],
        rush: e[n + 7]
      };
    },
    o = a(r);
  if (i === 0) return o;
  let s = a(r + 1),
    c = (e, t) => e + (t - e) * i;
  return {
    slip: [c(o.slip[0], s.slip[0]), c(o.slip[1], s.slip[1])],
    q: mixRotation(o.q, s.q, i),
    press: c(o.press, s.press),
    rush: c(o.rush, s.rush)
  };
}

const Xm = 1 / 120;

const Zm = .1;

const Qm = .6;

const $m = {
  until: 2.6,
  times: 1.8
};

const eh = {
  times: 6,
  over: 2.5
};

const th = .8;

const nh = e => 1 + (eh.times - 1) * (1 - smoothStep(0, eh.over, e));

const rh = .42;

const ih = 190;

const ah = .003;

const oh = 8e-4;

const sh = 9e-6;

const ch = 2 * Math.PI / 1.5;

const lh = .45;

const uh = 8;

const dh = .6;

const fh = e => dh * Math.tanh(e / dh);

const ph = 520;

const mh = 1.5;

const hh = 70;

const gh = 3;

const _h = 6;

const vh = 2.5;

const yh = .6;

// Simulate the loose sheets while the page is at the top.
function createFlights(e) {
  let t = Lm(e.seed ?? 5),
    n = e.frame,
    r = 0,
    i = 0,
    a = 0,
    o = Qm,
    s = [],
    c = () => {
      let t = 0;
      for (let r = 0; r < 64; r++) t += createRail(r, n, e.aspects[r % e.aspects.length]).life;
      return t / 64;
    },
    l = c() / e.count,
    u = (r, i) => {
      let a = r % e.aspects.length,
        o = createRail(r, n, e.aspects[a]),
        s = seededRandom(Math.imul(r + 1, 3266489909));
      return {
        n: r,
        picture: a,
        born: i,
        rail: o,
        flight: simulateFlight({
          air: t,
          seed: r,
          heading: o.angle,
          roll: o.roll,
          from: o.leaves,
          t0: i / 10,
          span: (o.life - o.freeAt) / 10
        }),
        axis: Math.PI / 2,
        curl: Math.PI / 2,
        thrown: 0,
        phase: s() * Math.PI * 2,
        offset: {
          x: {
            x: 0,
            v: 0
          },
          y: {
            x: 0,
            v: 0
          }
        },
        felt: [0, 0],
        turn: {
          x: {
            x: 0,
            v: 0
          },
          y: {
            x: 0,
            v: 0
          },
          z: {
            x: 0,
            v: 0
          }
        }
      };
    },
    d = t => e.backward ? t.rail.life - (r - t.born) : r - t.born,
    f = t => {
      let i = d(t),
        a = om(t.rail, i),
        o = {
          n: t.n,
          picture: t.picture,
          m: a.m,
          wrapped: a.wrapped,
          s: a.s,
          toward: a.toward,
          angle: t.rail.angle,
          roll: t.rail.roll,
          phase: t.phase + r * 9,
          axis: t.axis,
          pushed: [t.offset.x.x, t.offset.y.x],
          ...(e.backward ? {
            shows: smoothStep(0, th, r - t.born)
          } : {})
        };
      if (a.wrapped) return {
        ...o,
        x: a.x + t.offset.x.x,
        y: a.y + t.offset.y.x,
        q: t.rail.leaves,
        bend: 0,
        flutter: 0
      };
      let s = clamp((i - t.rail.freeAt) / (t.rail.life - t.rail.freeAt), 0, 1),
        c = flightAt(t.flight, s),
        l = frameScale(n),
        {
          thrown: u
        } = t;
      return {
        ...o,
        axis: t.curl,
        x: a.x + c.slip[0] * l * a.m + t.offset.x.x,
        y: a.y - c.slip[1] * l * a.m + t.offset.y.x,
        q: multiplyQuaternions(rotationVector([t.turn.x.x, t.turn.y.x, t.turn.z.x]), c.q),
        bend: 1.5 * c.press * (1 - u) + mh * u,
        flutter: .045 * c.rush + .05 * u
      };
    },
    p = (e, t, r) => {
      let i = Math.max(ih, rh * Math.min(n.width, n.height)),
        a = lensSize(n),
        o = a.R + a.a;
      for (let a of s) {
        let s = f(a),
          c = {
            x: n.width / 2 + s.x,
            y: n.height / 2 + s.y
          },
          l = pointerForce(c, i, e),
          u = Bp(Math.hypot(s.x - a.offset.x.x, s.y - a.offset.y.x), o),
          p = 1 - Math.exp(-t * uh);
        a.felt[0] += (l.fx * u * r - a.felt[0]) * p;
        a.felt[1] += (l.fy * u * r - a.felt[1]) * p;
        let [m, h] = a.felt;
        a.offset.x = spring(a.offset.x, m, t);
        a.offset.y = spring(a.offset.y, h, t);
        let g = Math.hypot(a.offset.x.v, a.offset.y.v),
          _ = Math.hypot(g, .6 * Vp * Math.hypot(a.offset.x.x, a.offset.y.x)),
          v = smoothStep(0, ph, _) * smoothStep(0, yh, d(a) - a.rail.freeAt);
        a.thrown += (v - a.thrown) * (1 - Math.exp(-t * (v > a.thrown ? _h : vh)));
        let y = g > hh ? Math.atan2(-a.offset.y.v, a.offset.x.v) - a.rail.roll : a.axis;
        a.curl += Math.atan(Math.tan(y - a.curl)) * (1 - Math.exp(-t * gh));
        let b = smoothStep(0, yh, d(a) - a.rail.freeAt),
          x = (c.x - e.x) * h - (c.y - e.y) * m,
          S = ch * ch,
          C = -(a.offset.y.v * ah + h * oh),
          w = -(a.offset.x.v * ah + m * oh);
        a.turn.x = spring(a.turn.x, S * b * fh(C), t, ch, lh);
        a.turn.y = spring(a.turn.y, S * b * fh(w), t, ch, lh);
        a.turn.z = spring(a.turn.z, S * b * fh(-x * sh), t, ch, lh);
      }
    },
    m = (e, t, n, c) => {
      let d = e * n;
      for (r += d * nh(i + d / 2), i += d; r >= o;) {
        s.push(u(a++, o));
        o += o < $m.until ? l / $m.times : l;
      }
      s = s.filter(e => r - e.born < e.rail.life);
      for (let n = e; n > 1e-9; n -= Xm) p(t, Math.min(Xm, n), c);
    };
  return {
    get time() {
      return r;
    },
    get sheets() {
      return s;
    },
    get frame() {
      return n;
    },
    step(e, t, n = 1, r = 1) {
      m(clamp(e, 0, Zm), t, n, r);
    },
    warm(e) {
      for (let t = 0; t < e; t += Zm) m(Zm, {
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        active: false
      }, 1, 1);
    },
    resize(t) {
      n = t;
      l = c() / e.count;
      for (let t of s) {
        let i = d(t),
          a = t.rail;
        t.rail = createRail(t.n, n, e.aspects[t.picture]);
        let o = i < a.freeAt ? i / a.freeAt * t.rail.freeAt : t.rail.freeAt + (i - a.freeAt) / (a.life - a.freeAt) * (t.rail.life - t.rail.freeAt);
        t.born = e.backward ? r - (t.rail.life - o) : r - o;
      }
    },
    poses: () => s.map(f)
  };
}

const xh = e => {
  let t = 1 / 0,
    n = 1 / 0,
    r = -1 / 0,
    i = -1 / 0;
  for (let a = 0; a < e.length; a++) {
    let o = e[a];
    if (o[0] < t) {
      t = o[0];
    }
    if (o[0] > r) {
      r = o[0];
    }
    if (o[1] < n) {
      n = o[1];
    }
    if (o[1] > i) {
      i = o[1];
    }
  }
  return [t, n, r, i];
};

const Sh = (e, t) => e[2] <= t[0] || t[2] <= e[0] || e[3] <= t[1] || t[3] <= e[1];

function Ch(e, t, n) {
  for (let r = 0; r < e.length; r++) {
    let i = e[r],
      a = e[(r + 1) % e.length],
      o = i[1] - a[1],
      s = a[0] - i[0],
      c = 1 / 0,
      l = -1 / 0,
      u = 1 / 0,
      d = -1 / 0;
    for (let e = 0; e < t.length; e++) {
      let n = t[e][0] * o + t[e][1] * s;
      if (n < c) {
        c = n;
      }
      if (n > l) {
        l = n;
      }
    }
    for (let e = 0; e < n.length; e++) {
      let t = n[e][0] * o + n[e][1] * s;
      if (t < u) {
        u = t;
      }
      if (t > d) {
        d = t;
      }
    }
    if (l <= u || d <= c) return false;
  }
  return true;
}

const wh = (e, t) => Ch(e, e, t) && Ch(t, e, t);

function Th(e, t) {
  return !Sh(xh(e), xh(t)) && wh(e, t);
}

const Eh = (e, t) => [e[0] - t[0], e[1] - t[1], e[2] - t[2]];

const Dh = (e, t) => e[0] * t[0] + e[1] * t[1] + e[2] * t[2];

const Oh = (e, t) => [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]];

function kh(e, t, n) {
  let [r, i,, a] = e.corners,
    o = Oh(Eh(i, r), Eh(a, r)),
    s = Math.hypot(...o) || 1,
    c = Math.sign(Dh(o, Eh(t, r)));
  return n.map(e => {
    let t = Dh(o, Eh(e, r)) / s;
    return Math.abs(t) < .5 ? 0 : Math.sign(t) * c;
  });
}

function Ah(e, t, n) {
  let r = kh(t, n, e.corners),
    i = kh(e, n, t.corners),
    a = r.every(e => e >= 0) || i.every(e => e <= 0);
  return a === (i.every(e => e >= 0) || r.every(e => e <= 0)) ? 0 : a ? 1 : -1;
}

const jh = e => {
  let t = 0;
  for (let n = 0; n < e.length; n++) {
    let [r, i] = e[n],
      [a, o] = e[(n + 1) % e.length];
    t += r * o - a * i;
  }
  return t / 2;
};

function Mh(e, t) {
  let n = jh(t) > 0 ? 1 : -1,
    r = e;
  for (let e = 0; e < t.length && r.length; e++) {
    let [i, a] = t[e],
      [o, s] = t[(e + 1) % t.length],
      c = e => n * ((o - i) * (e[1] - a) - (s - a) * (e[0] - i)),
      l = [];
    for (let e = 0; e < r.length; e++) {
      let t = r[e],
        n = r[(e + 1) % r.length],
        i = c(t),
        a = c(n);
      if (i >= 0) {
        l.push(t);
      }
      if (i * a < 0) {
        let e = i / (i - a);
        l.push([t[0] + (n[0] - t[0]) * e, t[1] + (n[1] - t[1]) * e]);
      }
    }
    r = l;
  }
  return r;
}

function Nh(e, t, [n, r]) {
  let [i, a,, o] = e.corners,
    s = Oh(Eh(a, i), Eh(o, i));
  return Dh(s, Eh(i, t)) / Dh(s, [n / t[2], -r / t[2], -1]);
}

function Ph(e, t, n) {
  let r = Mh(e.seen, t.seen);
  if (r.length < 3) return 0;
  let i = r.reduce((e, t) => e + t[0], 0) / r.length,
    a = r.reduce((e, t) => e + t[1], 0) / r.length,
    o = [[i, a], ...r.map(([e, t]) => [i + (e - i) * .8, a + (t - a) * .8])].map(r => {
      let i = Nh(t, n, r) - Nh(e, n, r);
      return Math.abs(i) < 1e-6 * n[2] ? 0 : Math.sign(i);
    });
  return o.every(e => e > 0) ? 1 : o.every(e => e < 0) ? -1 : 0;
}

const Fh = (e, t, n) => {
  let [r, i,, a] = e.corners,
    o = Oh(Eh(i, r), Eh(a, r)),
    s = Math.sqrt(Dh(o, o));
  return t.corners.every(e => Math.abs(Dh(o, Eh(e, r))) < 1e-6 * n[2] * s);
};

const Ih = (e, t) => {
  let [n, r] = [e.goal, t.goal];
  if (!n || !r || n.layer === void 0 || r.layer === void 0) return 0;
  let i = e => [e.reduce((e, t) => e + t[0], 0) / e.length, e.reduce((e, t) => e + t[1], 0) / e.length],
    [a, o] = [i(n.seen), i(r.seen)];
  return Math.hypot(a[0] - o[0], a[1] - o[1]) < .001 ? Math.sign(n.layer - r.layer) : 0;
};

const Lh = .02;

const Rh = {
  ranks: new Map(),
  shares: new Map()
};

const Bh = (e, t) => e.layer === void 0 || t.layer === void 0 ? 0 : Math.sign(e.layer - t.layer);

const Vh = (e, t) => {
  if (!!e.rises != !!t.rises) {
    let [n, r] = e.rises ? [e, t] : [t, e],
      i = r.sinks ? Math.sign((r.haze ?? 0) - (n.haze ?? 0)) : -1;
    return e === n ? i : -i;
  }
  return Number(!!t.sinks) - Number(!!e.sinks);
};

function Hh(e, t, n = e.map(e => xh(e.seen))) {
  let r = e.length,
    i = e.map(() => []),
    a = Array(r).fill(0);
  for (let o = 0; o < r; o++) for (let s = o + 1; s < r; s++) {
    if (Sh(n[o], n[s]) || !wh(e[o].seen, e[s].seen)) continue;
    let r = Bh(e[o], e[s]) || Ph(e[o], e[s], t) || Ah(e[o], e[s], t);
    if (r === 0) continue;
    let [c, l] = r === 1 ? [s, o] : [o, s];
    i[c].push(l);
    a[l]++;
  }
  let o = Array(r).fill(0),
    s = Array(r).fill(false);
  for (let t = 0; t < r; t++) {
    let n = -1;
    for (let t = 0; t < r; t++) {
      if (!s[t] && a[t] === 0 && (n === -1 || e[t].depth > e[n].depth)) {
        n = t;
      }
    }
    if (n === -1) for (let t = 0; t < r; t++) {
      if (!s[t] && (n === -1 || e[t].depth > e[n].depth)) {
        n = t;
      }
    }
    s[n] = true;
    o[n] = t;
    for (let e of i[n]) a[e]--;
  }
  return o;
}

function depthSort(e, t, n = Rh, r = false, i) {
  let a = e.length,
    o = e.map(e => n.ranks.get(e.key)),
    s = e => o[e],
    c = (t, n) => {
      let r = o[t],
        i = o[n];
      return r !== void 0 && i !== void 0 ? r < i : e[t].depth > e[n].depth;
    },
    l = e.map(e => e.goal ? {
      ...e,
      ...e.goal
    } : e),
    u = l.map(e => xh(e.seen)),
    d = null,
    f = () => d ??= Hh(l, t, u),
    p = e.map(() => []),
    m = new Int32Array(a),
    h = new Int32Array(a),
    g = 0,
    _ = (e, t) => {
      m[e] = ++g;
      h[0] = e;
      let n = 1;
      for (; n;) {
        let e = h[--n];
        if (e === t) return true;
        let r = p[e];
        for (let e = 0; e < r.length; e++) {
          if (m[r[e]] !== g) {
            m[r[e]] = g;
            h[n++] = r[e];
          }
        }
      }
      return false;
    },
    v = new Map(e.map((e, t) => [e.key, t]));
  for (let [t, n] of e.entries()) {
    let r = n.under === void 0 ? void 0 : v.get(n.under);
    if (r !== void 0 && Th(n.seen, e[r].seen)) {
      p[t].push(r);
    }
  }
  let y = new Map(),
    b = e.map(e => xh(e.seen)),
    x = e.map(e => Math.abs(jh(e.seen))),
    S = [],
    C = [],
    w = [];
  for (let o = 0; o < a; o++) for (let c = o + 1; c < a; c++) {
    if (Sh(b[o], b[c]) || !wh(e[o].seen, e[c].seen)) continue;
    let [a, l] = e[o].key < e[c].key ? [o, c] : [c, o],
      u = Bh(e[a], e[l]) || Bh({
        layer: e[a].sets
      }, {
        layer: e[l].sets
      }) || Vh(e[a], e[l]) || Ih(e[a], e[l]),
      d = `${e[a].key}:${e[l].key}`;
    if (u) {
      p[u === 1 ? l : a].push(u === 1 ? a : l);
      y.set(d, 1);
      continue;
    }
    let f = Math.min(x[o], x[c]),
      m = f > 0 ? Math.abs(jh(Mh(e[o].seen, e[c].seen))) / f : 0;
    y.set(d, m);
    let h = s(a),
      g = s(l),
      _ = !i || Th(Mh(e[o].seen, e[c].seen), i),
      v = !r && Fh(e[a], e[l], t);
    if (v) {
      S.push([a, l]);
    }
    let T = v ? 0 : Lh,
      E = _ && m > T && (n.shares.get(d) ?? 0) > T && h !== void 0 && g !== void 0,
      D = v && _ ? n.met?.get(d) : void 0;
    if (E) w.push({
      first: h < g ? a : l,
      then: h < g ? l : a,
      share: m
    });else if (D !== void 0) {
      let t = D === e[a].key ? a : l;
      w.push({
        first: t === a ? l : a,
        then: t,
        share: m
      });
    } else C.push([a, l]);
  }
  for (let {
    first: e,
    then: t
  } of w.sort((e, t) => t.share - e.share)) {
    if (!_(t, e)) {
      p[e].push(t);
    }
  }
  for (let [n, i] of C) {
    let [a, o] = [l[n], l[i]],
      s = r && !Sh(u[n], u[i]) && wh(a.seen, o.seen) ? Bh(a, o) || Ph(a, o, t) || Ah(a, o, t) : 0,
      c = e[n].under !== void 0 && e[n].under === e[i].under ? 0 : Ph(e[n], e[i], t),
      d = c && (!s || s === c) ? c : 0,
      [m, h] = d === 1 ? [i, n] : d === -1 || f()[n] < f()[i] ? [n, i] : [i, n];
    if (!_(h, m)) {
      p[m].push(h);
    }
  }
  let T = Array(a).fill(0);
  for (let e of p) for (let t of e) T[t]++;
  let E = [],
    D = Array(a).fill(false);
  for (let e = 0; e < a; e++) {
    let e = -1;
    for (let t = 0; t < a; t++) {
      if (!D[t] && T[t] === 0 && (e === -1 || c(t, e))) {
        e = t;
      }
    }
    D[e] = true;
    E.push(e);
    for (let t of p[e]) T[t]--;
  }
  let O = new Map(E.map((t, n) => [e[t].key, n])),
    k = new Map(n.met);
  for (let [t, n] of S) {
    let [r, i] = [e[t].key, e[n].key];
    k.set(`${r}:${i}`, O.get(r) > O.get(i) ? r : i);
  }
  return {
    order: E,
    last: {
      ranks: O,
      shares: y,
      met: k
    }
  };
}

// Free flight is driven only by time and the pointer. Account for the lens
// distortion when converting the cursor to coordinates on the paper.
function mapPointer(pointer, { width, height }) {
  const x = pointer.x - width / 2;
  const y = pointer.y - height / 2;
  const scale = 1 - lensPull(Math.hypot(x, y), Math.min(width, height));
  return {
    active: pointer.active,
    x: width / 2 + x * scale,
    y: height / 2 + y * scale,
    vx: pointer.vx * scale,
    vy: pointer.vy * scale,
  };
}

function project([x, y, z]) {
  const scale = cameraDistance / Math.max(1, cameraDistance - z);
  return [x * scale, -y * scale];
}

function createMotion({ aspects, count, frame }) {
  const flights = createFlights({ frame, aspects, count });
  const shapes = aspects.map(aspect => aspect >= 1 ? [1, 1 / aspect] : [aspect, 1]);
  const camera = [0, 0, cameraDistance];
  let previousOrder;
  flights.warm(1.5);

  return {
    resize: flights.resize,
    step(dt, pointer = idlePointer) {
      const { width, height } = flights.frame;
      flights.step(dt, mapPointer(pointer, flights.frame));
      const size = 325 * frameScale(flights.frame);
      const cards = flights.poses().map(pose => poseToCard(pose, size));
      const bounds = cards.map(card => {
        const corners = cardCorners(card, ...shapes[card.picture]);
        return { key: card.key, corners, seen: corners.map(project), depth: cameraDistance - card.at[2] };
      });
      // Keep overlapping sheets in a stable drawing order between frames.
      const viewport = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
        ([x, y]) => [x * width / 2, y * height / 2],
      );
      const { order, last } = depthSort(bounds, camera, previousOrder, false, viewport);
      previousOrder = last;
      return order.map(index => cards[index]);
    },
  };
}

export { createMotion, createPosters, createLayers, createLens, createWake, lensSize, depthRange, emptyTexture };
