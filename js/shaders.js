// Shared light, fog and forest-floor code used by every material in the world.
import * as THREE from 'three';

export const U = {
  uTime: { value: 0 }, uWind: { value: 1 },
  uSunDir: { value: new THREE.Vector3(-0.35, 0.6, -0.72).normalize() },
  uSun: { value: new THREE.Color() }, uSky: { value: new THREE.Color() }, uGnd: { value: new THREE.Color() },
  uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFogDen: { value: 0.03 },
  uZenith: { value: new THREE.Color() }, uGrassA: { value: new THREE.Color() }, uGrassB: { value: new THREE.Color() },
  uNight: { value: 0 }, uDapple: { value: 0.8 },
  uFox: { value: new THREE.Vector4(0, 0, 0, 0) }, uFoxCol: { value: new THREE.Color('#aaffd0') },
  uMap: { value: null }, uNoise: { value: null },
  uPointer: { value: new THREE.Vector4(0, 0, 0, 0) },
  uPond: { value: new THREE.Vector4(0, 0, 11.5, 0) }, // centre x and z, radius, water level
};

export const MAP = { x0: -44, u0: -36, w: 88, len: 248 }; // world area covered by the ground texture

export const common = /* glsl */ `
uniform float uTime, uWind, uFogDen, uNight, uDapple;
uniform vec3 uSunDir, uSun, uSky, uGnd, uFog, uFogSun, uZenith, uGrassA, uGrassB, uFoxCol;
uniform vec4 uFox, uPointer, uPond;
uniform sampler2D uMap, uNoise;
vec4 ground(vec2 xz){ return texture2D(uMap, vec2((xz.x + 44.0) / 88.0, (-xz.y + 36.0) / 248.0)); }
float leafLight(vec3 p){
  vec2 q = p.xz - uSunDir.xz / max(uSunDir.y, 0.3) * p.y;
  float a = texture2D(uNoise, q * 0.030 + vec2(sin(uTime * 0.16) * 0.004, 0.0)).r;
  float b = texture2D(uNoise, q * 0.115 + vec2(0.0, sin(uTime * 0.23) * 0.006)).g;
  return smoothstep(0.50, 0.66, a * 0.62 + b * 0.42);
}
vec3 lightUp(vec3 alb, vec3 N, vec3 p, float ao, float through){
  vec3 V = normalize(cameraPosition - p);
  float d = dot(N, uSunDir);
  float lit = smoothstep(-0.12, 0.42, d);
  float sh = mix(0.55, leafLight(p) * 1.45, uDapple);
  vec3 L = mix(uGnd, uSky, N.y * 0.5 + 0.5) * ao;
  L += uSun * lit * sh * mix(0.4, 1.0, ao);
  float back = pow(max(dot(-V, uSunDir), 0.0), 3.0);
  L += uSun * through * (0.22 + back * 1.5) * mix(0.35, 1.0, sh);
  float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(-V, uSunDir) + 0.25, 0.0);
  L += uSun * rim * 0.55 * ao;
  vec3 f = uFox.xyz - p; float fd = dot(f, f);
  L += uFoxCol * uFox.w * (0.35 + 0.65 * max(dot(N, normalize(f)), 0.0)) / (1.0 + fd * 0.55);
  return alb * L;
}
vec4 mistF(vec3 p){ // fog colour, and how much of it
  vec3 d = p - cameraPosition; float l = length(d); vec3 v = d / l;
  float low = 1.0 + 0.9 * exp(-max(p.y - cameraPosition.y + 1.6, 0.0) * 0.55);
  float swirl = texture2D(uNoise, p.xz * 0.012 + vec2(uTime * 0.0035, uTime * 0.002)).r;
  float f = 1.0 - exp(-pow(l * uFogDen * low * (0.65 + 0.7 * swirl), 1.45));
  float s = pow(max(dot(v, uSunDir), 0.0), 5.0);
  return vec4(mix(uFog, uFogSun, s), clamp(f, 0.0, 1.0));
}
vec3 mist(vec3 col, vec3 p){ vec4 m = mistF(p); return mix(col, m.rgb, m.a); }
`;

// Only for the pictures' side: relief from a height, and stone with grain, chips and cracks.
const relief = /* glsl */ `
vec3 bump(vec3 N, vec3 p, float h, float k){ vec3 dx = dFdx(p), dy = dFdy(p), a = cross(dy, N), b = cross(N, dx); float det = dot(dx, a); vec3 g = sign(det) * (dFdx(h) * a + dFdy(h) * b); return normalize(max(abs(det), 1e-9) * N - k * g); }
vec4 tri(vec3 p, vec3 N, float s){ vec3 w = pow(abs(N), vec3(4.0)); w /= w.x + w.y + w.z; return texture2D(uNoise, p.zy * s) * w.x + texture2D(uNoise, p.xz * s) * w.y + texture2D(uNoise, p.xy * s) * w.z; }
float wetness(vec3 p){ return smoothstep(uPond.w + 0.42, uPond.w + 0.06, p.y) * smoothstep(uPond.z + 5.0, uPond.z + 2.5, length(p.xz - uPond.xy)); }
vec4 stoneSkin(vec3 p, vec3 N){ // grain, height, crack, lichen
  vec4 a = tri(p, N, 0.23), b = tri(p + 3.1, N, 0.93); float crack = 1.0 - smoothstep(0.006, 0.035, abs(a.g * 0.8 + b.b * 0.2 - 0.5)); crack *= smoothstep(0.45, 0.62, a.b);
  return vec4(a.r * 0.6 + b.g * 0.45, a.r * 0.55 + b.r * 0.32 - crack * 0.4, crack, smoothstep(0.6, 0.67, b.a * 0.55 + a.a * 0.45)); }
`;
export function material(vertexShader, fragmentShader, extra = {}, opts = {}) {
  return new THREE.ShaderMaterial({ uniforms: { ...U, ...extra }, vertexShader: common + vertexShader, fragmentShader: common + relief + fragmentShader, ...opts });
}

const wind = /* glsl */ `
vec3 sway(vec3 p, float amt){
  float g = texture2D(uNoise, p.xz * 0.016 + vec2(uTime * 0.021, uTime * 0.03)).r - 0.5;
  float t = sin(uTime * 1.7 + p.x * 0.7 + p.z * 0.5) * 0.35 + g * 2.4;
  return p + vec3(t, -abs(t) * 0.22, t * 0.55) * amt * uWind;
}`;

// Everything that lies at the surface of the pond shares this: waves, what they mirror, and the glitter of the moon.
const surface = /* glsl */ `
uniform sampler2D uMirror; uniform vec2 uRes; uniform float uMir; uniform vec4 uRings[9];
float wave(vec2 p){ float t = uTime; return texture2D(uNoise, p * 0.045 + t * vec2(0.0052, 0.0034)).r * 0.9 + texture2D(uNoise, p * 0.13 - t * vec2(0.0061, 0.0108)).g * 0.34 + texture2D(uNoise, p * 0.41 + t * vec2(0.021, -0.013)).b * 0.085; }
vec3 waveN(vec2 p, float far){ float e = 0.07 + far * 0.004, h = wave(p); vec2 n = vec2(wave(p + vec2(e, 0.0)) - h, wave(p + vec2(0.0, e)) - h) / e * 0.15; n *= mix(1.0, 0.55, smoothstep(8.0, 26.0, far));
  for (int i = 0; i < 9; i++){ float k = uRings[i].z; if (k > 5.0) continue; vec2 q = p - uRings[i].xy; float r = length(q), f = r - 0.12 - k * 0.98, e = f * 2.1 / (1.0 + k * 0.75); // the ring widens into many as it travels, short waves in front
    n += q / max(r, 0.05) * sin(f * mix(9.0, 17.0, clamp(r / (k + 0.4), 0.0, 1.0))) * exp(-e * e) * exp(-k * 0.95) * uRings[i].w * 0.3; }
  return normalize(vec3(-n.x, 1.0, -n.y)); }
vec3 mirrored(vec3 N, vec3 V, vec3 p){ vec3 R = reflect(-V, N); R.y = abs(R.y);
  if (uMir > 0.5) { vec2 uv = gl_FragCoord.xy / uRes; uv += vec2(N.x * 0.55, -N.z * 1.7) * 0.62; uv.y += 0.004; uv = clamp(uv, 0.003, 0.997); uv.x = 1.0 - uv.x; return 0.5 * (texture2D(uMirror, uv + vec2(0.0, 0.004)).rgb + texture2D(uMirror, uv - vec2(0.0, 0.004)).rgb); }
  float s = max(dot(R, uSunDir), 0.0); vec3 sky = mix(mix(uFog, uFogSun, pow(s, 4.0)), uZenith, smoothstep(0.05, 0.7, R.y)); float az = atan(R.x, -R.z), tr = smoothstep(0.52, 0.62, texture2D(uNoise, vec2(az * 1.3, 0.2 + R.y * 0.05)).r) * smoothstep(0.62, 0.15, R.y); return mix(sky, uFog * 0.35, tr * 0.7); }
vec3 glitter(vec3 N, vec3 V, vec2 p){ vec3 g = texture2D(uNoise, p * 0.9 + uTime * vec2(0.03, -0.021)).rgb - 0.5; vec3 M = normalize(N + vec3(g.x, 0.0, g.y) * 0.11); float a = max(dot(reflect(-V, M), uSunDir), 0.0), b = max(dot(reflect(-V, N), uSunDir), 0.0); return vec3(1.0, 0.97, 0.86) * (pow(a, 700.0) * 5.0 + pow(b, 220.0) * 0.5) + uFogSun * pow(b, 18.0) * 0.12; }
float fresnel(vec3 N, vec3 V){ return 0.05 + 0.95 * pow(1.0 - max(dot(N, V), 0.0), 3.1); }`;

export const glsl = {
  floorV: `varying vec3 vP; varying vec3 vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }`,
  floorF: `varying vec3 vP; varying vec3 vN; void main(){
    #ifdef MIRROR
    if (vP.y < uPond.w) discard;
    #endif
    vec4 g = ground(vP.xz); vec3 n1 = texture2D(uNoise, vP.xz * 0.11).rgb, n2 = texture2D(uNoise, vP.xz * 0.47).rgb;
    float path = smoothstep(0.35, 0.72, g.g + (n1.r - 0.5) * 0.55 + (n2.g - 0.5) * 0.35);
    vec3 earth = mix(vec3(0.115, 0.078, 0.045), vec3(0.27, 0.2, 0.12), n2.r * 0.7 + n1.b * 0.4);
    vec3 moss = mix(uGrassA * 0.42, mix(uGrassA, uGrassB, 0.18), smoothstep(0.25, 0.8, n1.g * 0.6 + n2.r * 0.45)); moss = mix(moss, earth, smoothstep(0.6, 0.75, n2.b) * 0.35);
    vec3 litter = mix(earth, vec3(0.34, 0.2, 0.07), smoothstep(0.62, 0.7, n2.b) * 0.6);
    vec3 N = normalize(vN + vec3(n2.r - 0.5, 0.0, n2.g - 0.5) * 0.5);
    float wet = wetness(vP); vec3 alb = mix(moss, litter, path); alb = mix(alb, earth * 0.8, wet * 0.6) * (1.0 - 0.45 * wet);
    vec3 c = lightUp(alb, N, vP, g.b, 0.0);
    gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  grassV: wind + `attribute vec4 aSeed; varying vec3 vP; varying float vH, vTone, vAO; varying vec3 vN; uniform float uTile;
    void main(){
      vec2 c = cameraPosition.xz + vec2(0.0, -uTile * 0.42);
      vec2 xz = c + mod(aSeed.xy * uTile - c, uTile) - uTile * 0.5;
      vec4 g = ground(xz); float grow = clamp(g.a * 1.25 - aSeed.w * 0.32, 0.0, 1.0);
      float edge = smoothstep(uTile * 0.5, uTile * 0.36, length(xz - c));
      float patchy = texture2D(uNoise, xz * 0.05).g;
      float h = (0.16 + 0.46 * patchy) * (0.6 + aSeed.w * 0.7) * grow * edge;
      float a = aSeed.z * 6.2831; vec2 dir = vec2(cos(a), sin(a));
      float t = position.y; vec3 p = vec3(xz.x, g.r - 0.03, xz.y);
      p.xz += dir * position.x * (0.6 + 0.6 * aSeed.w) * (0.35 + h);
      p.y += t * h; p.xz += vec2(-dir.y, dir.x) * t * t * h * (0.35 + 0.4 * aSeed.w);
      p = sway(p, t * t * h * 0.55);
      vec2 away = p.xz - uPointer.xz; float k = exp(-dot(away, away) * 1.6) * uPointer.w * t; p.xz += normalize(away + 0.001) * k * 0.42; p.y -= k * h * 0.55;
      vP = p; vH = t; vAO = g.b; vTone = texture2D(uNoise, xz * 0.021 + vec2(uTime * 0.021, uTime * 0.03)).r * 0.75 + aSeed.w * 0.28 + patchy * 0.2;
      vN = normalize(vec3(-dir.y * 0.45, 1.0, dir.x * 0.45));
      if (h < 0.03) p.y -= 9.0;
      gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  grassF: `varying vec3 vP; varying float vH, vTone, vAO; varying vec3 vN; void main(){
      vec3 alb = mix(uGrassA * 0.55, mix(uGrassA, uGrassB, smoothstep(0.45, 0.95, vTone)), 0.2 + 0.8 * vH);
      vec3 c = lightUp(alb, vN, vP, vAO * (0.45 + 0.55 * vH), vH * 0.55);
      gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  barkV: `attribute float aMoss; varying vec3 vP, vN; varying vec2 vUv; varying float vMoss, vAO;
    void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vUv = uv + instanceMatrix[3].xz * 0.13; vMoss = aMoss;
      vAO = mix(0.45, 1.0, smoothstep(-0.2, 1.6, position.y)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  barkF: `varying vec3 vP, vN; varying vec2 vUv; varying float vMoss, vAO; uniform vec3 uBark; void main(){
      float a = texture2D(uNoise, vUv * vec2(1.0, 0.16)).r, b = texture2D(uNoise, vUv * vec2(3.1, 0.42)).g, d = texture2D(uNoise, vP.xz * 0.2 + vP.y * 0.13).b;
      float ridge = smoothstep(0.3, 0.72, a * 0.55 + b * 0.5);
      vec3 alb = mix(uBark * 0.32, uBark * 1.25, ridge);
      vec3 N = bump(normalize(vN), vP, ridge + b * 0.4, 0.045);
      float m = smoothstep(0.46, 0.66, vMoss * 0.55 + d * 0.42 + vN.y * 0.45 + ridge * 0.08);
      alb = mix(alb, mix(uGrassA * 0.55, uGrassB * 0.8, b), m);
      vec3 c = lightUp(alb, N, vP, vAO * (0.55 + 0.45 * ridge), 0.0);
      gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  leafV: wind + `attribute vec3 aPuff; varying vec3 vLt; varying vec4 vFg; varying vec2 vUv; varying float vShade;
    void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vec3 o = (instanceMatrix * vec4(aPuff, 1.0)).xyz;
      vec3 n = normalize(w.xyz - o + vec3(0.0, 0.35, 0.0)); w.xyz = sway(w.xyz, 0.075 + 0.05 * uv.y); vLt = lightUp(vec3(1.0), n, w.xyz, 1.0, 0.8); vFg = mistF(w.xyz); vUv = uv; vShade = fract(aPuff.x * 7.31 + instanceMatrix[3].x);
      gl_Position = projectionMatrix * viewMatrix * w; }`,
  leafF: `varying vec3 vLt; varying vec4 vFg; varying vec2 vUv; varying float vShade; uniform sampler2D uTex; uniform vec3 uLeafA, uLeafB; uniform float uTint, uCut; void main(){
      vec4 t = texture2D(uTex, vUv); float a = clamp((t.a - 0.42) / max(fwidth(t.a), 0.0001) + 0.5, 0.0, 1.0); if (a < uCut) discard;
      vec3 alb = mix(uLeafA, uLeafB, t.r * 0.75 + vShade * 0.35 - 0.1) * mix(vec3(1.0), uGrassB * 2.1, uTint) * (1.0 - 0.45 * uNight * step(0.01, uTint));
      vec3 c = alb * vLt * (0.5 + 0.5 * t.r);
      gl_FragColor = vec4(mix(c, vFg.rgb, vFg.a), a); }`,

  stoneV: `attribute float aSeedS; varying vec3 vP, vN, vL; varying float vAO; void main(){
      #ifdef USE_INSTANCING
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vL = position + instanceMatrix[3].xyz;
      #else
        vec4 w = modelMatrix * vec4(position, 1.0); vN = normalize(mat3(modelMatrix) * normal); vL = position + modelMatrix[3].xyz;
      #endif
      vP = w.xyz; vec4 g = ground(w.xz); vAO = mix(0.4, 1.0, smoothstep(-0.1, 0.9, w.y - g.r)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  stoneF: `varying vec3 vP, vN, vL; varying float vAO; void main(){
      vec3 n0 = normalize(vN); vec4 k = stoneSkin(vL, n0);
      vec3 alb = mix(vec3(0.115, 0.12, 0.108), vec3(0.45, 0.435, 0.37), smoothstep(0.2, 0.85, k.x)); alb = mix(alb, vec3(0.52, 0.55, 0.36), k.w * 0.5); alb *= 1.0 - 0.55 * k.z;
      vec3 N = bump(n0, vP, k.y, 0.075);
      float m = smoothstep(0.74, 1.02, n0.y * 0.55 + k.x * 0.62 + (1.0 - vAO) * 0.25 + (k.y - 0.4) * 0.2); alb = mix(alb, mix(uGrassA * 0.42, uGrassB * 0.66, k.x), m * 0.92); N = normalize(mix(N, n0, m * 0.5));
      float wet = wetness(vP); alb *= 1.0 - 0.5 * wet;
      vec3 c = lightUp(alb, N, vP, vAO * (1.0 - 0.35 * k.z), 0.0); vec3 H = normalize(normalize(cameraPosition - vP) + uSunDir); c += uSun * pow(max(dot(N, H), 0.0), mix(18.0, 90.0, wet)) * mix(0.02, 0.32, wet) * (1.0 - k.z);
      gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  // a standing stone: weathered like the others, with a drawing cut into its front
  faceV: `varying vec3 vP, vN, vL, vO, vON; varying float vAO; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vO = position; vON = normal; vL = position + modelMatrix[3].xyz;
      vec4 g = ground(w.xz); vAO = mix(0.4, 1.0, smoothstep(-0.1, 0.9, w.y - g.r)); gl_Position = projectionMatrix * viewMatrix * w; }`,
  faceF: `varying vec3 vP, vN, vL, vO, vON; varying float vAO; uniform sampler2D uCarve; uniform float uWake; uniform vec3 uGlow; uniform vec4 uBox; uniform vec4 uCut2; void main(){
      // uBox: size of the drawing, its height on the stone, how rounded its edge is. uCut2: which part of the canvas, size of the stone
      vec2 uv = vec2(vO.x / uBox.x + 0.5, (vO.y - uBox.z) / uBox.y + 0.5); vec2 q = abs(uv - 0.5); q.x = mix(q.x, length(uv - 0.5), uBox.w); float in0 = smoothstep(0.5, 0.485, max(q.x, q.y)) * smoothstep(0.55, 0.85, vON.z);
      uv.x = uv.x * uCut2.x + uCut2.y; vec2 e = vec2(1.0 / 320.0, 1.0 / 448.0) * 1.6; vec4 t = texture2D(uCarve, uv) * in0;
      float gx = (texture2D(uCarve, uv + vec2(e.x, 0.0)).r - texture2D(uCarve, uv - vec2(e.x, 0.0)).r) * in0, gy = (texture2D(uCarve, uv + vec2(0.0, e.y)).r - texture2D(uCarve, uv - vec2(0.0, e.y)).r) * in0;
      vec3 n0 = normalize(vN), n1 = texture2D(uNoise, vL.xy * 0.19 + vL.z * 0.17).rgb, n2 = texture2D(uNoise, vL.xy * 0.71 + vL.z * 0.6).rgb; vec4 k = stoneSkin(vL, n0);
      vec3 alb = mix(vec3(0.15, 0.152, 0.135), vec3(0.5, 0.485, 0.41), smoothstep(0.15, 0.9, k.x)); alb = mix(alb, vec3(0.55, 0.56, 0.38), k.w * 0.4 * (1.0 - t.r)); alb *= (1.0 - 0.7 * t.r) * (1.0 - 0.4 * k.z);
      vec2 b = abs(vO.xy) / uCut2.zw; float rimM = pow(max(b.x, 0.0), 6.0) * 0.34 + pow(max(b.y, 0.0), 8.0) * 0.4;
      float m = smoothstep(0.62, 0.86, vN.y * 0.7 + n1.g * 0.62 + rimM + (1.0 - vAO) * 0.4) * (1.0 - 0.6 * max(t.r, t.g)); alb = mix(alb, mix(uGrassA * 0.55, uGrassB * 0.7, n2.r), m);
      vec3 right = normalize(cross(vec3(0.0, 1.0, 0.0), vN) + vec3(0.0001));
      vec3 N = normalize(bump(n0, vP, k.y, 0.06) + right * gx * 1.3 + vec3(0.0, 1.0, 0.0) * gy * 1.3);
      vec3 c = lightUp(alb, N, vP, vAO, 0.0);
      float rise = smoothstep(0.0, 0.16, uWake * 1.3 - uv.y - (n1.r - 0.5) * 0.3);
      c += uGlow * (t.g * 2.5 + t.r * 0.13) * rise * (1.0 - m * 0.5) * (0.8 + 0.5 * uNight);
      gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  // a forest spirit: a ball of moss with two sprouts and bright eyes
  spiritV: `varying vec3 vP, vN, vO; uniform float uLit; void main(){ vec3 p = position; p.y *= 1.0 + 0.05 * sin(uTime * 2.3); p.xz *= 1.0 - 0.03 * sin(uTime * 2.3); vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vO = position; gl_Position = projectionMatrix * viewMatrix * w; }`,
  spiritF: `varying vec3 vP, vN, vO; uniform float uLit, uEye; void main(){ if (uEye > 0.5) { gl_FragColor = vec4(mist(vec3(1.5, 1.32, 0.85) * (1.0 + uLit), vP), 1.0); return; }
      vec3 n = texture2D(uNoise, vO.xy * 0.9 + vO.z * 0.7).rgb, f = texture2D(uNoise, vO.xy * vec2(3.1, 1.3) + vO.z).rgb; vec3 alb = mix(uGrassA * 0.7, uGrassB * 1.15, f.g * 0.8 + n.r * 0.3); vec3 N = normalize(vN + (f - 0.5) * 1.1);
      vec3 c = lightUp(alb, N, vP, 0.85, 0.5) + uFoxCol * uLit * (0.25 + 0.5 * pow(1.0 - max(dot(normalize(cameraPosition - vP), vN), 0.0), 2.0)); gl_FragColor = vec4(mist(c, vP), 1.0); }`,
  lanternV: `varying vec3 vP, vO; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vO = position; gl_Position = projectionMatrix * viewMatrix * w; }`,
  lanternF: `varying vec3 vP, vO; uniform vec3 uGlow; uniform float uWake; void main(){ float bar = step(0.8, abs(sin(atan(vO.z, vO.x) * 3.0))) + step(0.15, abs(vO.y)); vec3 c = mix(uGlow * (0.5 + 3.2 * uWake) * (0.92 + 0.08 * sin(uTime * 7.0)), vec3(0.03, 0.025, 0.02), clamp(bar, 0.0, 1.0)); gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  shroomV: `varying vec3 vP, vN; varying float vCap; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vCap = smoothstep(0.1, 0.16, position.y); gl_Position = projectionMatrix * viewMatrix * w; }`,
  shroomF: `varying vec3 vP, vN; varying float vCap; void main(){ vec3 alb = mix(vec3(0.55, 0.5, 0.4), vec3(0.5, 0.42, 0.24), vCap); vec3 f = uFox.xyz - vP; float near = uFox.w / (1.0 + dot(f, f) * 0.18);
      vec3 c = lightUp(alb, vN, vP, 0.8, 0.5) + uFoxCol * (uNight * 0.55 + near * 0.5) * (0.35 + 0.65 * vCap) * (0.75 + 0.25 * sin(uTime * 1.1 + vP.x * 3.0)); gl_FragColor = vec4(mist(c, vP), 1.0); }`,

  skyV: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.0); gl_Position = p.xyww; }`,
  skyF: `varying vec3 vD; uniform float uMoon; void main(){
      vec3 d = normalize(vD); float s = max(dot(d, uSunDir), 0.0);
      vec3 hor = mix(uFog, uFogSun, pow(s, 5.0)); vec3 c = mix(hor, uZenith, smoothstep(0.04, 0.75, d.y));
      c += uFogSun * (pow(s, 40.0) * 0.5 + pow(s, 9.0) * 0.18) * (1.0 - uNight * 0.75);
      float az = atan(d.x, -d.z);
      for (int i = 0; i < 3; i++){ float k = float(i); float n = texture2D(uNoise, vec2(az * (1.1 + k * 0.6) + k * 0.37, 0.13 + k * 0.21 + d.y * 0.015)).r;
        float trunk = smoothstep(0.60 - k * 0.015, 0.64, n) * smoothstep(0.62, 0.1, d.y); c = mix(c, hor * (0.80 - k * 0.10), trunk * (0.28 + k * 0.10) * (1.0 - pow(s, 3.0) * 0.8)); }
      float can = texture2D(uNoise, vec2(az * 0.9, d.y * 1.4)).g * 0.6 + texture2D(uNoise, vec2(az * 3.1, d.y * 4.2)).r * 0.4;
      c = mix(c, mix(uZenith, hor, 0.35) * 0.62, smoothstep(0.5, 0.62, can + d.y * 0.18) * smoothstep(0.22, 0.6, d.y) * 0.75 * (1.0 - uMoon));
      if (uMoon > 0.01){ vec2 q = vec2(az, d.y) * 1.0; vec2 g = floor(q * 90.0); float r = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453); vec2 f = fract(q * 90.0) - 0.5;
        c += vec3(0.85, 0.95, 1.0) * step(0.972, r) * smoothstep(0.22, 0.0, length(f)) * (0.5 + 0.5 * sin(uTime * 1.5 + r * 400.0)) * uMoon * smoothstep(0.12, 0.4, d.y);
        float disc = smoothstep(0.99885, 0.99905, s); float mare = texture2D(uNoise, d.xy * 3.4).r; c += (vec3(1.0, 0.96, 0.84) * (0.42 + 0.75 * smoothstep(0.3, 0.7, mare)) * disc * 1.15 + vec3(0.55, 0.7, 0.75) * pow(s, 260.0) * 0.55) * uMoon; }
      gl_FragColor = vec4(c, 1.0); }`,

  shaftV: `attribute vec4 aShaft; attribute vec2 aQ; varying vec2 vQ; varying float vA; void main(){
      vec3 base = vec3(aShaft.x, ground(aShaft.xy).r - 0.5, aShaft.y); vec3 ax = uSunDir; vec3 mid = base + ax * 7.0; vec3 sd = normalize(cross(ax, cameraPosition - mid));
      vec3 p = base + ax * aQ.y * 19.0 + sd * (aQ.x - 0.5) * aShaft.z * (0.7 + 0.5 * aQ.y); vQ = aQ; float l = distance(base.xz, cameraPosition.xz);
      vA = smoothstep(2.5, 9.0, l) * smoothstep(58.0, 26.0, l) * (0.55 + 0.45 * sin(uTime * 0.31 + aShaft.w * 6.28)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  shaftF: `varying vec2 vQ; varying float vA; uniform float uShafts; void main(){ float x = 1.0 - abs(vQ.x - 0.5) * 2.0; float n = texture2D(uNoise, vec2(vQ.x * 0.35 + uTime * 0.004, vQ.y * 0.05)).r;
      float a = smoothstep(0.0, 0.7, x) * smoothstep(0.0, 0.22, vQ.y) * smoothstep(1.0, 0.55, vQ.y) * vA * (0.3 + n); gl_FragColor = vec4(uFogSun * a * 0.16 * uShafts, 1.0); }`,

  moteV: `attribute vec4 aM; varying float vA, vK; uniform float uPx, uBox, uFest; void main(){
      vec3 c = cameraPosition + vec3(0.0, 1.2, -uBox * 0.42); vec3 s = vec3(uBox, 7.0, uBox); vec3 q = aM.xyz * s + vec3(sin(uTime * 0.21 + aM.w * 50.0) * 0.8 + uTime * 0.12, sin(uTime * 0.33 + aM.w * 90.0) * 0.6 + uTime * 0.03, cos(uTime * 0.17 + aM.w * 70.0) * 0.8);
      vec3 p = c + mod(q - c, s) - s * 0.5; vec4 v = viewMatrix * vec4(p, 1.0); vK = step(0.62, aM.w);
      float fly = vK * max(uNight, uFest) * pow(max(sin(uTime * (0.7 + aM.w) + aM.w * 200.0), 0.0), 2.0) * 1.7; float dust = (1.0 - uNight) * 0.5 * (0.25 + leafLight(p));
      vA = (fly + dust) * smoothstep(uBox * 0.5, uBox * 0.3, -v.z) * smoothstep(0.4, 1.6, -v.z); gl_PointSize = min(uPx * (vK * max(uNight, uFest) * 0.11 + 0.028 * (1.0 + aM.w)) / -v.z, 60.0); gl_Position = projectionMatrix * v; }`,
  moteF: `varying float vA, vK; uniform float uFest; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - d, 0.0), 2.2); gl_FragColor = vec4(mix(uFogSun, mix(uFogSun, vec3(0.85, 1.0, 0.42), 0.85), max(uNight, uFest) * vK) * a * vA, 1.0); }`,

  wispV: `attribute vec4 aW; varying float vA; uniform float uPx, uShow; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); vA = uShow * (0.7 + 0.3 * sin(uTime * 3.0 + aW.x * 9.0)) * aW.z; gl_PointSize = min(uPx * aW.y / -v.z, 140.0); gl_Position = projectionMatrix * v; }`,
  wispF: `varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(1.0 - d, 0.0), 3.0) * 0.55 + smoothstep(0.22, 0.08, d) * 1.6; gl_FragColor = vec4(mix(uFoxCol, vec3(1.0), smoothstep(0.3, 0.0, d) * 0.7) * a * vA, 1.0); }`,

  waterV: `varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  waterF: surface + `varying vec3 vP; void main(){
      vec3 V = cameraPosition - vP; float far = length(V); V /= far; vec3 N = waveN(vP.xz, far); float F = fresnel(N, V);
      float d0 = uPond.w - ground(vP.xz).r + (texture2D(uNoise, vP.xz * 0.37).r - 0.5) * 0.09; if (d0 < -0.04) discard; float bend = max(d0, 0.0);
      vec2 b = vP.xz - V.xz * bend * 0.75 / max(V.y + 0.35, 0.4) + N.xz * bend * 0.6; float d = max(uPond.w - ground(b).r, 0.0), len = d * (1.0 + 0.7 / max(V.y + 0.35, 0.4));
      vec4 s1 = texture2D(uNoise, b * 0.55), s2 = texture2D(uNoise, b * 1.7 + 0.3); float peb = smoothstep(0.42, 0.6, s2.r) * smoothstep(0.3, 0.55, s1.g);
      vec3 bed = mix(vec3(0.075, 0.062, 0.04), mix(vec3(0.2, 0.19, 0.16), vec3(0.36, 0.31, 0.23), s2.b), peb); bed = mix(bed, vec3(0.05, 0.1, 0.045), smoothstep(0.55, 0.75, s1.b) * 0.7);
      vec2 cq = b * 0.33; float c1 = texture2D(uNoise, cq + uTime * vec2(0.011, 0.007)).r, c2 = texture2D(uNoise, cq * 1.23 - uTime * vec2(0.009, 0.012)).g, ca = pow(1.0 - abs(c1 - c2), 14.0) * exp(-d * 0.8);
      vec3 under = bed * (uSky * 1.5 + uSun * (0.3 + ca * 1.1)) * exp(-len * vec3(2.6, 1.25, 1.15)) + vec3(0.003, 0.026, 0.03) * (uSky * 3.0 + 0.2) * (1.0 - exp(-len * 0.9));
      vec3 c = mix(under, mirrored(N, V, vP), F) + glitter(N, V, vP.xz);
      float lap = d0 + (texture2D(uNoise, vP.xz * 0.6 + uTime * 0.012).g - 0.5) * 0.08; c += uSky * 0.35 * smoothstep(0.07, 0.03, lap) * smoothstep(-0.02, 0.02, lap);
      vec4 m = mistF(vP); gl_FragColor = vec4(mix(c, m.rgb, m.a * 0.8), smoothstep(-0.04, 0.05, d0)); }`,

  koiV: `varying vec2 vUv; varying vec3 vP; uniform float uSwim, uBend; void main(){ vUv = uv; vec3 p = position; float t = 1.0 - uv.x; p.z += -uBend * (t * t * 0.62 + (1.0 - t) * (1.0 - t) * 0.22) + sin(uSwim * 5.2 - t * 4.2) * 0.17 * t * t + sin(uSwim * 5.2) * 0.012; vec4 w = modelMatrix * vec4(p, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  koiF: surface + `varying vec2 vUv; varying vec3 vP; uniform sampler2D uTex; uniform float uShade, uDive; void main(){
      vec3 V = cameraPosition - vP; float far = length(V); V /= far; vec3 N = waveN(vP.xz, far); vec4 t = texture2D(uTex, vUv + N.xz * vec2(0.10, 0.16)); if (t.a < 0.2) discard;
      if (uShade > 0.5) { gl_FragColor = vec4(0.0, 0.012, 0.014, t.a * (0.5 - 0.2 * uDive)); return; }
      float y = (vUv.y - 0.5) * 2.0, back = sqrt(max(1.0 - y * y * 3.4, 0.0)); vec3 c = t.rgb * t.rgb * (uSky * 2.3 + uSun * (0.4 + 0.75 * back) + 0.2) * vec3(0.72, 0.95, 0.98) * exp(-uDive * vec3(2.1, 0.85, 0.75)) + vec3(0.0, 0.012, 0.015) * uDive;
      float F = fresnel(N, V); c = mix(c, mirrored(N, V, vP), F * 0.85) + glitter(N, V, vP.xz) * 0.8; gl_FragColor = vec4(mist(c, vP), t.a * (0.88 - 0.36 * uDive)); }`,
  dropV: `attribute vec4 aW; varying float vA; uniform float uPx; void main(){ vec4 v = viewMatrix * vec4(position, 1.0); vA = aW.z; gl_PointSize = clamp(uPx * aW.y / -v.z, 1.5, 40.0) * step(0.01, vA); gl_Position = projectionMatrix * v; }`,
  dropF: `varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float d = length(q); if (d > 1.0) discard; float glint = smoothstep(0.5, 0.1, length(q - vec2(0.2, -0.3))); gl_FragColor = vec4((uSky * (0.7 + 1.6 * d * d) * smoothstep(1.0, 0.8, d) + vec3(0.95, 1.0, 0.98) * glint * 1.5) * vA, 1.0); }`,

  padV: `varying vec3 vP, vN; varying vec2 vQ; varying float vS; void main(){ vec3 p = position; float r = length(p.xz) * 2.0; vS = fract(instanceMatrix[3].x * 3.7); p.y += smoothstep(0.8, 1.0, r) * 0.05 * (0.4 + vS) + sin(atan(p.z, p.x) * 5.0 + vS * 9.0) * 0.012 * r; vec4 w = instanceMatrix * vec4(p, 1.0); w.y += sin(uTime * 0.8 + w.x * 1.3) * 0.012 * (0.3 + r); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normalize(vec3(-p.x * 0.5 * r, 1.0, -p.z * 0.5 * r))); vQ = position.xz * 2.0; gl_Position = projectionMatrix * viewMatrix * w; }`,
  padF: `varying vec3 vP, vN; varying vec2 vQ; varying float vS; void main(){ float r = length(vQ), a = atan(vQ.y, vQ.x); vec4 n = texture2D(uNoise, vQ * 0.6 + vS); float vein = pow(abs(cos(a * 9.0 + n.r * 0.6)), 26.0) * smoothstep(0.02, 0.3, r) * (1.0 - r * 0.5) + pow(abs(cos(a * 27.0)), 30.0) * 0.4 * smoothstep(0.45, 0.8, r);
      vec3 alb = mix(vec3(0.035, 0.12, 0.05), vec3(0.13, 0.27, 0.08), n.g * 0.8 + vS * 0.3); alb = mix(alb, vec3(0.27, 0.4, 0.15), vein * 0.5); alb = mix(alb, vec3(0.3, 0.13, 0.1), smoothstep(0.86, 1.0, r) * 0.7 + smoothstep(0.72, 0.8, n.b) * 0.4);
      vec3 N = bump(normalize(vN), vP, vein * 0.5 + n.r * 0.6, 0.02), V = normalize(cameraPosition - vP), H = normalize(V + uSunDir); vec3 c = lightUp(alb, N, vP, 0.95, 0.15); c += uSun * pow(max(dot(N, H), 0.0), 60.0) * 0.55 + uSky * pow(1.0 - max(dot(N, V), 0.0), 4.0) * 0.5; gl_FragColor = vec4(mist(c, vP), 1.0); }`,
  lotusV: `varying vec3 vP, vN; varying vec2 vT; varying float vS; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); w.y += sin(uTime * 0.8 + instanceMatrix[3].x * 1.3) * 0.012; vS = fract(instanceMatrix[3].x * 5.3); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal); vT = uv; gl_Position = projectionMatrix * viewMatrix * w; }`,
  lotusF: `varying vec3 vP, vN; varying vec2 vT; varying float vS; void main(){ if (vT.x < 0.0) { gl_FragColor = vec4(mist(vec3(1.5, 0.95, 0.25) * (0.5 + 0.9 * uNight), vP), 1.0); return; }
      vec3 N = normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0); float line = pow(abs(cos(vT.y * 14.0)), 8.0) * 0.12; vec3 alb = mix(vec3(0.9, 0.88, 0.78), mix(vec3(0.85, 0.35, 0.5), vec3(0.72, 0.62, 0.9), vS), smoothstep(0.25, 1.0, vT.x) * 0.8) * (1.0 - line);
      vec3 c = lightUp(alb, N, vP, 0.6 + 0.4 * vT.x, 0.8) + alb * vec3(0.5, 0.42, 0.3) * uNight * (0.55 * (1.0 - vT.x) + 0.12); gl_FragColor = vec4(mist(c, vP), 1.0); }`,
  reedV: wind + `attribute float aTone; varying vec3 vP, vN; varying float vH, vT; void main(){ vec4 w = instanceMatrix * vec4(position, 1.0); vH = position.y / 1.9; w.xyz = sway(w.xyz, vH * vH * 0.16); vP = w.xyz; vN = normalize(mat3(instanceMatrix) * normal + vec3(0.0, 0.6, 0.0)); vT = aTone; gl_Position = projectionMatrix * viewMatrix * w; }`,
  reedF: `varying vec3 vP, vN; varying float vH, vT; void main(){ vec3 alb = vT > 0.5 ? vec3(0.16, 0.085, 0.045) : mix(uGrassA * 0.45, uGrassB * 0.95, vH); vec3 c = lightUp(alb, normalize(vN), vP, 0.45 + 0.55 * vH, 0.5 * vH); gl_FragColor = vec4(mist(c, vP), 1.0); }`,
  vapourV: `attribute vec4 aV; varying vec2 vUv; varying float vA; varying vec3 vP; void main(){ vUv = position.xy; vec3 c = vec3(aV.x + sin(uTime * 0.05 + aV.w * 9.0) * 2.2, uPond.w + 0.32 + aV.w * 0.3, aV.y); vec3 d = c - cameraPosition; vec3 R = normalize(cross(d, vec3(0.0, 1.0, 0.0))); vec3 p = c + R * position.x * aV.z + vec3(0.0, position.y * 0.62, 0.0); vP = p; vA = smoothstep(4.0, 10.0, length(d)) * (0.6 + 0.4 * sin(uTime * 0.13 + aV.w * 20.0)); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  vapourF: `varying vec2 vUv; varying float vA; varying vec3 vP; void main(){ vec2 q = vUv; float n = texture2D(uNoise, vP.xy * vec2(0.05, 0.16) + vec2(uTime * 0.006, 0.0)).r; float a = smoothstep(1.0, 0.1, length(q)) * smoothstep(0.3, 0.75, n) * vA; vec4 m = mistF(vP + normalize(vP - cameraPosition) * 60.0); gl_FragColor = vec4(m.rgb * 1.25 + uSky * 0.2, a * 0.3); }`,
  petalV: `attribute vec4 aM; varying vec2 vUv; varying vec3 vP; varying float vA, vS; uniform float uShow; void main(){ vec3 s = vec3(15.0, 8.0, 15.0), c = cameraPosition + vec3(0.0, 1.0, -7.5); vec3 q = aM.xyz * s + vec3(uTime * (0.22 + aM.w * 0.2) + sin(uTime * 0.6 + aM.w * 40.0) * 0.5, -uTime * (0.24 + aM.w * 0.16), cos(uTime * 0.5 + aM.w * 30.0) * 0.4); vec3 o = c + mod(q - c, s) - s * 0.5;
      float a = uTime * (0.9 + aM.w) + aM.w * 60.0, b = uTime * 0.7 + aM.x * 40.0; vec3 X = vec3(cos(a), sin(a) * 0.5, sin(a) * 0.8), Y = normalize(cross(X, vec3(sin(b), 0.4, cos(b)))); vec3 p = o + (X * position.x + Y * position.y * 0.62) * (0.055 + aM.w * 0.035); p += normalize(cross(X, Y)) * position.x * position.x * 0.03; vUv = position.xy; vP = p; vS = aM.w; float z = distance(p, cameraPosition); vA = smoothstep(1.2, 2.6, z) * uShow; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
  petalF: `varying vec2 vUv; varying vec3 vP; varying float vA, vS; void main(){ float x = vUv.x * 0.5 + 0.5, w = sin(3.1416 * pow(x, 0.7)) * 0.9; if (abs(vUv.y) > w || vA < 0.02) discard; vec3 c = mix(vec3(0.95, 0.86, 0.7), vec3(0.98, 0.62, 0.55), step(0.5, vS)) * (uSky * 0.8 + uSun * 0.55) * (0.75 + 0.35 * x); gl_FragColor = vec4(mist(c, vP), vA * 0.95); }`,
  emberF: `varying vec3 vP, vO; uniform vec3 uGlow; uniform float uWake; void main(){ gl_FragColor = vec4(mist(uGlow * (0.4 + 2.4 * uWake) * (0.85 + 0.15 * sin(uTime * 1.6)), vP), 1.0); }`,
};
