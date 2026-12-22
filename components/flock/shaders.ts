/** GLSL for the flock. `COMMON` is shared so the simulation and the drawing agree on who has left. */

const COMMON = /* glsl */ `
  precision highp float;
  precision highp sampler2D;

  // Birds peel off in a sweep from left to right, with some noise. The two
  // leaders (rand.w = 2) always go last, so the dots of the ö land after the name.
  float delayOf(vec4 from, vec4 r) {
    if (r.w > 1.5) return 0.8;
    return clamp((from.x * 0.5 + 0.5) * 0.42 + r.x * 0.3, 0.0, 0.74);
  }
  float modeOf(float w) { return floor(floor(w) / 4.0); }
  float tintOf(float w) { return mod(floor(w), 4.0); }
  float spanOf(float w) { return fract(w) * 160.0; }
`

export const QUAD_VERT = /* glsl */ `
  in vec3 position;
  out vec2 vUv;
  void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }
`

export const SIM_FRAG = /* glsl */ `
  ${COMMON}
  uniform sampler2D uPos, uVel, uRand, uA, uB, uPath;
  uniform vec4 uInfo[16];
  uniform vec4 uAncA, uAncB;       // centre xy, half size xy (world)
  uniform vec2 uMoveA, uMoveB;     // how far each anchor moved this frame
  uniform float uT, uDt, uFlowT, uFlowDt, uProg, uHaste;
  uniform vec4 uRoam;              // centre xy, half size xy
  uniform float uRoamZ;
  uniform vec3 uRules;             // separation, alignment, cohesion
  uniform vec4 uPtr;               // xy, strength, radius
  uniform vec4 uScare;             // xy, radius, power
  in vec2 vUv;
  layout(location = 0) out vec4 oPos;
  layout(location = 1) out vec4 oVel;

  vec3 pathAt(float row, float u) {
    float x = u * 127.0;
    int i = int(floor(x));
    int j = min(i + 1, 127);
    return mix(texelFetch(uPath, ivec2(i, int(row)), 0), texelFetch(uPath, ivec2(j, int(row)), 0), x - floor(x)).xyz;
  }

  // A murmuration without neighbour lookups: every bird circles inside one soft
  // body, and the body is stretched, bent and squeezed by slow waves.
  vec3 murmur(vec4 r) {
    float sep = uRules.x, ali = uRules.y, coh = uRules.z;
    float rad = pow(r.z, 0.45);
    float way = mix(r.y > 0.5 ? 1.0 : -1.0, 1.0, smoothstep(0.0, 0.55, ali));
    float th = r.x * 6.2831 + uT * way * (0.55 + 0.35 * (1.0 - rad));
    float v = r.y * 2.0 - 1.0;
    float ring = sqrt(max(0.0, 1.0 - v * v)) * rad;
    float size = mix(0.6, 1.45, sep) * mix(1.7, 0.5, coh);
    vec3 p = vec3(cos(th) * ring, v * rad, sin(th) * ring) * vec3(uRoam.z, uRoam.w, 2.2) * size;
    float a = 0.45 * sin(uT * 0.27) + p.x * 0.10 * sin(uT * 0.41);
    p.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * p.xy;
    p.y += sin(p.x * 0.7 + uT * 0.9) * uRoam.w * 0.42;
    p.x += sin(p.y * 0.9 - uT * 0.6) * uRoam.z * 0.16;
    p *= 0.82 + 0.26 * sin(uT * 0.6 + v * 2.6 + r.x * 1.5);
    p.xy += uRoam.xy + vec2(sin(uT * 0.23) * uRoam.z * 0.22, sin(uT * 0.37 + 1.0) * uRoam.w * 0.2);
    p.z += uRoamZ;
    return p;
  }

  void main() {
    vec4 P = texture(uPos, vUv), V = texture(uVel, vUv), r = texture(uRand, vUv);
    vec4 A = texture(uA, vUv), B = texture(uB, vUv);
    bool left = uProg > delayOf(A, r);
    vec4 T = left ? B : A;
    vec4 anc = left ? uAncB : uAncA;
    float mode = modeOf(T.w);

    vec3 goal, drive = vec3(0.0);
    bool wrapped = false;
    if (mode > 2.5) {
      goal = murmur(r);
    } else if (mode > 1.5) {
      vec4 info = uInfo[int(T.y)];
      float u = fract(T.x + uFlowT * info.x);
      float before = fract(T.x + (uFlowT - uFlowDt) * info.x);
      wrapped = info.y < 0.5 && u < before;
      vec3 a = pathAt(T.y, u), b = pathAt(T.y, fract(u + 0.008));
      vec2 tan2 = b.xy - a.xy;
      if (info.y < 0.5 && u > 0.98) tan2 = a.xy - pathAt(T.y, u - 0.008).xy;
      vec2 nrm = normalize(vec2(-tan2.y, tan2.x) + 1e-6);
      float sway = 0.12 * sin(uT * 1.7 + r.w * 40.0);
      goal = vec3(anc.xy + (a.xy + nrm * (T.z + sway) * info.z) * anc.zw, info.w + (r.y - 0.5) * 0.5);
      drive = vec3(tan2 / 0.008 * info.x * anc.zw * (uFlowDt / max(uDt, 1e-4)), 0.0);
    } else {
      goal = vec3(anc.xy + T.xy * anc.zw, T.z);
      if (mode < 0.5) // hovering birds never quite sit still
        goal.xy += vec2(sin(uT * 1.9 + r.y * 40.0), cos(uT * 1.6 + r.z * 40.0)) * 0.012;
    }

    vec3 d = goal - P.xyz;
    float L = length(d);
    float near = 1.0 - smoothstep(0.25, 2.0, L);

    vec3 want = d * mix(2.4, 7.0, near) * uHaste;
    float vmax = (8.0 + r.y * 4.0) * uHaste;
    want *= min(1.0, vmax / max(length(want), 1e-4));
    want += drive;

    // on the way they fly arcs, not straight lines
    vec3 drift = vec3(
      sin(P.y * 1.0 + uT * 0.8 + r.x * 5.0),
      sin(P.x * 0.8 - uT * 0.7 + r.y * 5.0),
      sin(P.x * 0.6 + P.y * 0.7 + uT * 0.6 + r.z * 5.0));
    want += drift * (1.0 + 2.6 * r.z) * smoothstep(0.35, 2.6, L);
    if (mode > 2.5) {
      float wild = 1.0 - smoothstep(0.0, 0.5, uRules.y);
      want += vec3(sin(uT * 3.1 + r.x * 90.0), cos(uT * 2.7 + r.y * 90.0), sin(uT * 2.3 + r.z * 90.0)) * wild * 3.2;
    }

    V.xyz = mix(V.xyz, want, 1.0 - exp(-mix(2.6, 9.0, near) * uHaste * uDt));

    // the pointer is a falcon: close birds get out of the way, faster when it is fast
    vec2 q = P.xy - uPtr.xy;
    float ql = length(q);
    float f = smoothstep(uPtr.w, 0.0, ql) * uPtr.z;
    vec2 away = q / max(ql, 0.02);
    V.xy += (away + vec2(-away.y, away.x) * 0.45 * (r.x - 0.3)) * f * 95.0 * uDt;
    V.z += (r.y - 0.25) * f * 60.0 * uDt;

    vec2 s = P.xy - uScare.xy;
    float sl = length(s);
    float sf = smoothstep(uScare.z, 0.0, sl) * uScare.w;
    V.xyz += vec3(s / max(sl, 0.05) + vec2(0.0, 0.7), r.y - 0.4) * sf * (60.0 + 60.0 * r.z) * uDt;

    float sp = length(V.xyz);
    V.xyz *= min(1.0, 17.0 * uHaste / max(sp, 1e-4));

    float settled = mode < 1.5 ? 1.0 - smoothstep(0.05, 0.4, L + sp * 0.03) : 0.0;
    V.w = mix(V.w, settled, 1.0 - exp(-7.0 * uDt));

    P.xyz += V.xyz * uDt;
    if (mode < 2.5) P.xy += (left ? uMoveB : uMoveA) * (0.35 + 0.65 * near); // ride along with the page
    if (wrapped) { P.xyz = goal; V.xyz = drive; }

    // wings: hard work when climbing or turning, gliding when falling
    float effort = clamp(0.55 + V.y * 0.10 + length(want - V.xyz) * 0.05, 0.25, 1.5);
    P.w = mod(P.w + uDt * mix(8.0, 19.0, r.z * 0.4 + effort * 0.5), 6283.18);

    oPos = P;
    oVel = V;
  }
`

export const BIRD_VERT = /* glsl */ `
  ${COMMON}
  uniform mat4 viewMatrix, projectionMatrix;
  uniform sampler2D uPos, uVel, uRand, uA, uB;
  uniform vec4 uInfo[16];
  uniform float uT, uFlowT, uProg, uPx, uDim, uInk, uAlive, uClear;
  uniform vec3 uSky;
  in vec3 position;
  in float aWing;                  // -1 / 0 / +1: which side, 0 for the body
  in vec3 aSit;                    // the same vertex in the sitting pose; z: 0 on the folded wing
  in ivec2 aRef;
  out vec3 vColor;

  const vec3 LIT[4] = vec3[4](vec3(0.96, 0.93, 0.86), vec3(0.70, 0.57, 1.0), vec3(0.42, 0.88, 0.76), vec3(1.0, 0.85, 0.46));
  const vec3 SHADE[4] = vec3[4](vec3(0.38, 0.31, 0.60), vec3(0.30, 0.15, 0.72), vec3(0.05, 0.36, 0.34), vec3(0.66, 0.46, 0.13));

  void main() {
    vec4 P = texelFetch(uPos, aRef, 0), V = texelFetch(uVel, aRef, 0), r = texelFetch(uRand, aRef, 0);
    vec4 A = texelFetch(uA, aRef, 0), B = texelFetch(uB, aRef, 0);
    float dl = delayOf(A, r);
    float k = smoothstep(dl, dl + 0.3, uProg);
    vec4 T = uProg > dl ? B : A;
    float mode = modeOf(T.w);
    float span = mix(spanOf(A.w), spanOf(B.w), k) * uPx;
    float perch = (mode > 0.5 && mode < 1.5) ? V.w : 0.0;

    if (mode > 1.5 && mode < 2.5) {
      vec4 info = uInfo[int(T.y)];
      float u = fract(T.x + uFlowT * info.x);
      if (info.y < 0.5) span *= smoothstep(0.0, 0.07, u) * smoothstep(1.0, 0.93, u);
    }
    span *= smoothstep(r.x * 0.7, r.x * 0.7 + 0.3, uAlive);

    span *= mix(1.0, smoothstep(-2.8, -1.2, P.z), uClear); // nobody in the distance

    float face = r.y > 0.5 ? 1.0 : -1.0;
    vec3 rest = vec3(0.72, 0.52, 0.2);
    vec3 f = normalize(V.xyz * (1.0 - 0.75 * V.w) + rest * (0.2 + 3.0 * V.w));
    // tilted to the camera, so you read wings and not a dash; each bird banks a little
    vec3 upRef = normalize(vec3(0.35 * sin(uT * 0.8 + P.x * 0.6 + r.y * 2.0), 0.5, 0.86));
    vec3 right = normalize(cross(f, upRef));
    vec3 up = cross(right, f);

    float reach = abs(position.x);
    float amp = mix(0.85, 0.42, V.w);
    float ang = (0.16 + sin(P.w - reach * 1.6) * amp) * abs(aWing);
    vec3 local = vec3(aWing * reach * cos(ang), position.y + reach * sin(ang), position.z);
    if (aWing == 0.0) local.x = position.x;
    // landing: the wings close and the bird turns side on
    float sit = smoothstep(0.62, 0.72, perch); // quick: the shapes in between are not birds
    vec3 body = mix(right * local.x + up * local.y + f * local.z, vec3(aSit.x * face, aSit.y, 0.0), sit);
    vec3 world = P.xyz + body * span * 0.5;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);

    vec3 n = normalize(up * cos(ang) - right * aWing * sin(ang));
    float light = dot(n, normalize(vec3(0.25, 0.8, 0.45))) * 0.5 + 0.5;
    float wave = 0.5 + 0.5 * sin(P.x * 0.85 + P.y * 0.6 - uT * 1.25);  // shimmer running through the flock
    float lit = clamp(light * 0.7 + wave * 0.42 - 0.06, 0.0, 1.0);

    int ta = int(tintOf(A.w)), tb = int(tintOf(B.w));
    vec3 shade = mix(SHADE[ta], SHADE[tb], k), bright = mix(LIT[ta], LIT[tb], k);
    vec3 c = mix(shade, bright, lit * lit * (3.0 - 2.0 * lit));
    // starling feathers: petrol and violet where the wing turns away
    float edge = pow(1.0 - abs(n.z), 1.5) * (1.0 - sit);
    c = mix(c, mix(shade, bright, 0.18 + 0.82 * aSit.z), sit);
    c = mix(c, mix(vec3(0.44, 0.26, 0.93), vec3(0.18, 0.66, 0.58), wave), edge * 0.45);
    vec3 dark = mix(vec3(0.05, 0.03, 0.12), vec3(0.17, 0.08, 0.38), mix(lit, 1.0 - aSit.z, sit));
    if (tb == 3) dark = vec3(1.0, 0.85, 0.46);
    c = mix(c, dark, uInk);
    float far = smoothstep(1.5, -9.0, P.z);
    vColor = mix(c, uSky, clamp(far * 0.8 + (mode > 2.5 ? uDim : 0.0), 0.0, 0.94));
  }
`

export const BIRD_FRAG = /* glsl */ `
  precision highp float;
  in vec3 vColor;
  out vec4 outColor;
  void main() { outColor = vec4(vColor, 1.0); }
`
