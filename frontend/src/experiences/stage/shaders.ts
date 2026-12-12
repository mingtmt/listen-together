/* GLSL for the stage. All colors are raw sRGB values (no color management). */

export const FLOOR_VERT = /* glsl */ `
varying vec3 vWorld;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vWorld = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

export const FLOOR_FRAG = /* glsl */ `
uniform float uTime;
uniform float uEnergy;
uniform float uBeatT;
uniform float uFx;
uniform float uBass;
uniform float uMid;
uniform vec3 uAccent;
uniform vec3 uAccent2;
uniform vec4 uPool[10];
uniform vec3 uPoolCol[10];
uniform int uPoolN;
varying vec3 vWorld;

void main() {
  vec2 p = vWorld.xz;
  vec2 q = p * 0.5;
  vec2 g = abs(fract(q - 0.5) - 0.5) / max(fwidth(q), vec2(0.0001));
  float line = 1.0 - clamp(min(g.x, g.y), 0.0, 1.0);
  float dist = length(p - vec2(0.0, -1.0));
  float fade = exp(-dist * 0.05);

  vec3 col = vec3(0.012, 0.012, 0.028);
  col += uAccent * 0.07 * exp(-dist * 0.1);
  // Grid glow: beat punch + real bass (a wave of brightness runs outwards with the bass).
  float runOut = 0.55 + 0.45 * sin(dist * 0.55 - uTime * 4.0);
  float glowAmt = 0.1 + 0.5 * uEnergy * uFx + (0.5 * runOut + 0.25) * uBass * uFx + 0.12 * uMid * uFx;
  col += mix(uAccent, uAccent2, 0.5 + 0.5 * sin(dist * 0.3 - uTime)) * line * glowAmt * fade;
  col += uAccent * uBass * uFx * 0.16 * exp(-dist * 0.14);

  // Shock ring running out from the stage on each beat.
  float ringR = uBeatT * 26.0;
  float ring = smoothstep(1.3, 0.0, abs(dist - ringR)) * (1.0 - uBeatT) * uEnergy * uFx;
  col += uAccent2 * ring * (0.25 + line * 0.6);

  for (int i = 0; i < 10; i++) {
    if (i >= uPoolN) break;
    float d = length(p - uPool[i].xy);
    float a = smoothstep(uPool[i].z, 0.0, d);
    col += uPoolCol[i] * a * a * uPool[i].w;
  }
  gl_FragColor = vec4(col, 0.74);
}`;

export const BEAM_VERT = /* glsl */ `
uniform float uLen;
varying float vT;
varying vec3 vN;
varying vec3 vV;
void main() {
  vT = clamp(-position.y / uLen, 0.0, 1.0);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * normal);
  vV = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

export const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
varying float vT;
varying vec3 vN;
varying vec3 vV;
void main() {
  float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.7);
  float along = pow(1.0 - vT, 1.1) * smoothstep(0.0, 0.04, vT);
  float a = edge * along * uIntensity * 1.05;
  gl_FragColor = vec4(uColor * a, a);
}`;

export const SCREEN_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const SCREEN_FRAG = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uGrid;
uniform float uEnergy;
uniform float uTime;
uniform float uFx;
uniform float uReflect;
uniform vec3 uAccent;
uniform vec3 uAccent2;
uniform sampler2D uSpec; // N x 1 RGBA8: r = bar, g = peak cap
uniform float uBars;
uniform float uBass;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb;

  // Spectrum bars (LED rows) in the free band under the cover / title.
  const float BAND_LO = 0.035;
  const float BAND_HI = 0.215;
  if (vUv.y > BAND_LO && vUv.y < BAND_HI && vUv.x > 0.04 && vUv.x < 0.96) {
    float x = (vUv.x - 0.04) / 0.92 * uBars;
    float bi = floor(x);
    vec2 sv = texture2D(uSpec, vec2((bi + 0.5) / uBars, 0.5)).rg;
    float y = (vUv.y - BAND_LO) / (BAND_HI - BAND_LO);
    const float ROWS = 12.0;
    float ry = floor(y * ROWS);
    float rowC = (ry + 0.5) / ROWS;
    float cell = smoothstep(0.5, 0.32, abs(fract(x) - 0.5)) * smoothstep(0.5, 0.3, abs(fract(y * ROWS) - 0.5));
    float lit = step(rowC, sv.r);
    float cap = step(abs(rowC - sv.g), 0.5 / ROWS) * step(0.02, sv.g);
    vec3 lc = mix(uAccent, uAccent2, clamp(rowC * 0.9 + x / uBars * 0.3, 0.0, 1.0));
    lc = mix(lc, vec3(1.0), smoothstep(0.7, 1.0, rowC) * 0.5);
    c = c * 0.55 + lc * (lit * 0.95 + cap * 1.1 + 0.05) * cell * (0.8 + 0.5 * uBass);
  }
  vec2 cell = fract(vUv * uGrid);
  float d = length(cell - 0.5);
  c *= mix(0.4, 1.0, smoothstep(0.66, 0.3, d));
  c *= 0.78 + 0.4 * uEnergy * uFx;
  c += uAccent * 0.18 * uEnergy * uFx * (0.4 + 0.6 * vUv.y);
  float sweep = smoothstep(0.03, 0.0, abs(fract(vUv.y * 0.6 - uTime * 0.05) - 0.5));
  c += vec3(0.05) * sweep;
  float vig = smoothstep(0.0, 0.12, vUv.x) * smoothstep(1.0, 0.88, vUv.x) * smoothstep(0.0, 0.1, vUv.y) * smoothstep(1.0, 0.9, vUv.y);
  c *= 0.55 + 0.45 * vig;
  if (uReflect > 0.5) {
    float a = (1.0 - vUv.y) * (1.0 - vUv.y) * 0.9;
    gl_FragColor = vec4(c * 0.8, a);
  } else {
    gl_FragColor = vec4(c, 1.0);
  }
}`;

export const PEOPLE_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
varying float vUser;
varying float vH;
void main() {
  mat4 im = instanceMatrix;
  vec4 wp = modelMatrix * im * vec4(position, 1.0);
  vec4 mv = viewMatrix * wp;
  vN = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(im) * normal);
  vV = normalize(-mv.xyz);
  vCol = instanceColor;
  vUser = gl_InstanceID == 0 ? 1.0 : 0.0;
  vH = wp.y;
  gl_Position = projectionMatrix * mv;
}`;

export const PEOPLE_FRAG = /* glsl */ `
uniform float uEnergy;
uniform float uFx;
uniform vec3 uBeamTint;
varying vec3 vN;
varying vec3 vV;
varying vec3 vCol;
varying float vUser;
varying float vH;
void main() {
  float ndv = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float rim = pow(1.0 - ndv, 2.4);
  vec3 base = vec3(0.012, 0.012, 0.03) + vCol * 0.07;
  float top = clamp(normalize(vN).y * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = base + uBeamTint * top * 0.1 * (0.3 + uEnergy);
  col += vCol * rim * (0.55 + 1.1 * uEnergy * uFx + vUser * 0.7);
  col += vCol * vUser * 0.12;
  gl_FragColor = vec4(col, 1.0);
}`;

/* LED columns of the 3D spectrum (instanced boxes, base at y = 0, scaled in y). */
export const BARS_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vCol;
varying float vFrac;
varying float vWorldY;
void main() {
  mat4 im = instanceMatrix;
  vec4 wp = modelMatrix * im * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * mat3(im) * normal);
  vCol = instanceColor;
  vFrac = position.y;
  vWorldY = wp.y;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

export const BARS_FRAG = /* glsl */ `
uniform float uGlow;
varying vec3 vN;
varying vec3 vCol;
varying float vFrac;
varying float vWorldY;
void main() {
  float seg = smoothstep(0.14, 0.3, fract(vWorldY * 7.0));
  float front = clamp(vN.z, 0.0, 1.0);
  float top = clamp(vN.y, 0.0, 1.0);
  vec3 lit = vCol * (0.55 + 0.9 * vFrac) * (0.35 + 0.65 * front + 0.6 * top);
  lit = mix(lit, vec3(1.0), smoothstep(0.8, 1.0, vFrac) * 0.35);
  vec3 col = vec3(0.01, 0.01, 0.02) + lit * mix(0.35, 1.0, seg) * (0.8 + uGlow);
  gl_FragColor = vec4(col, 1.0);
}`;
