export const MAX_FOCI = 12

const noise = /* glsl */ `
float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 x){
  vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z);
}`

export const tissueVertex = /* glsl */ `
attribute vec4 color;
varying vec3 vPos; varying vec3 vNor; varying float vAo;
invariant gl_Position;
void main(){
  vec4 w = modelMatrix * vec4(position, 1.);
  vPos = w.xyz; vNor = mat3(modelMatrix) * normal; vAo = color.r;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

export const depthFragment = `void main(){ gl_FragColor = vec4(1.); }`

export const tissueFragment = /* glsl */ `
uniform vec3 uBase, uFold, uSignal, uPick;
uniform float uGlass, uTime, uPicked, uGhost, uFade;
uniform vec4 uFoci[${MAX_FOCI}];
uniform float uGain[${MAX_FOCI}];
varying vec3 vPos; varying vec3 vNor; varying float vAo;
${noise}
void main(){
  vec3 V = normalize(cameraPosition - vPos);
  vec3 N = normalize(vNor);
  // Fine surface relief, so the glaze is not perfectly smooth.
  vec3 q = vPos * 26.;
  float n0 = noise(q);
  N = normalize(N + .05 * (vec3(noise(q + vec3(.35,0,0)), noise(q + vec3(0,.35,0)), noise(q + vec3(0,0,.35))) - n0));

  vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
  vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
  vec3 back = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 key = normalize(-.55 * right + .85 * up + .6 * back);
  vec3 rim = normalize(.9 * right + .15 * up - .5 * back);

  float ao = smoothstep(.05, .92, vAo);
  float glaze = noise(vPos * 2.6) * .6 + noise(vPos * 9.) * .4;
  vec3 tint = mix(uFold, uBase * (.93 + .12 * glaze), ao);
  tint = mix(tint, uPick, uPicked * .72 * (.45 + .55 * ao));

  float kd = dot(N, key), wrap = max(0., (kd + .45) / 1.45);
  float nv = max(0., dot(N, V));
  vec3 lit = tint * (wrap * vec3(1.02, .98, .9) + vec3(.33, .37, .34) * (.65 + .35 * dot(N, up)));
  float spec = pow(max(0., dot(N, normalize(key + V))), 70.) * .2 + pow(max(0., dot(N, normalize(key + V))), 14.) * .05;
  lit += spec * ao + max(0., dot(N, rim)) * vec3(.82, .95, .84) * .13 * ao;

  float fres = pow(1. - nv, 2.1);
  vec3 glass = mix(uSignal, vec3(1.), .55);
  float glassA = .035 + fres * .42 + (1. - ao) * .075;

  float a = 0.;
  for (int i = 0; i < ${MAX_FOCI}; i++) {
    float d = distance(vPos, uFoci[i].xyz) / max(uFoci[i].w, .001);
    a += uGain[i] * exp(-d * d * 1.6);
  }
  a *= .72 + .28 * noise(vPos * 7. + vec3(0., uTime * .35, 0.));
  a = min(a, 1.4);
  vec3 fire = mix(uSignal, vec3(1.), smoothstep(.55, 1.4, a) * .55) * (.55 + .6 * ao);

  vec3 dimmed = mix(lit, lit * .34 + glass * fres * .2, uGlass);
  vec3 ghost = glass * (.35 + .65 * nv * .4 + fres * .5);
  float g = uGlass * uGhost;
  vec3 col = mix(dimmed, ghost, g);
  float alpha = mix(1., glassA, g);
  float w = clamp(a, 0., 1.);
  col = mix(col, fire, w * .92);
  alpha = mix(alpha, max(alpha, .82), w);
  gl_FragColor = vec4(col, alpha * uFade);
  #include <colorspace_fragment>
}`

export const backdropVertex = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }`
export const backdropFragment = /* glsl */ `
uniform vec3 uIn, uOut; uniform vec2 uCenter; uniform float uAspect;
varying vec2 vUv;
void main(){
  vec2 d = (vUv - uCenter) * vec2(uAspect, 1.);
  vec3 c = mix(uIn, uOut, smoothstep(.0, .75, length(d) / max(1., uAspect * .8)));
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 400.;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`

export const fibreVertex = /* glsl */ `
attribute float aSeed, aOrder, aRadius, aRoot; uniform float uGrowth; varying float vT, vSeed, vAt, vOn;
void main(){
  vT = uv.x; vSeed = aSeed; vAt = aRoot < 0. ? uv.x : aRoot;
  vOn = smoothstep(aOrder, aOrder + .16, uGrowth + .02);
  float taper = aRoot < 0. ? 1. : 1. - .75 * uv.x;
  vec3 p = position + normal * aRadius * (vOn * (.5 + 1.2 * uGrowth) * taper - 1.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`
export const fibreFragment = /* glsl */ `
uniform vec3 uColor; uniform float uTime, uReveal, uTempo, uOpacity, uGrowth; varying float vT, vSeed, vAt, vOn;
void main(){
  if (vAt > uReveal || vOn < .01) discard;
  float p = pow(fract(vT * .9 - uTime * uTempo - vSeed), 9.);
  float ends = smoothstep(0., .08, vT) * smoothstep(1., .92, vT);
  gl_FragColor = vec4(mix(uColor, vec3(1.), p * .5), (.1 + .14 * uGrowth + p * .7) * ends * vOn * uOpacity);
  #include <colorspace_fragment>
}`

export const sparkVertex = /* glsl */ `
attribute vec3 aP1, aP2, aP3; attribute float aSeed, aOrder;
uniform float uGrowth, uTime, uReveal, uTempo, uSize; varying float vA;
void main(){
  float t = fract(aSeed * 7.31 + uTime * uTempo * (.45 + .4 * aSeed)), s = 1. - t;
  vec3 p = s*s*s*position + 3.*s*s*t*aP1 + 3.*s*t*t*aP2 + t*t*t*aP3;
  vA = smoothstep(0., .1, t) * smoothstep(1., .88, t) * step(t, uReveal) * step(aOrder, uGrowth);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * (.5 + aSeed) / -mv.z;
}`
export const budVertex = /* glsl */ `
attribute float aOrder, aRoot; uniform float uGrowth, uReveal, uSize; varying float vA;
void main(){
  float on = smoothstep(aOrder, aOrder + .16, uGrowth + .02);
  vA = on * step(aRoot, uReveal) * .8;
  vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * on / -mv.z;
}`
export const glowVertex = /* glsl */ `
attribute float aSize; attribute float aGain; uniform float uSize; varying float vA;
void main(){ vA = aGain; vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; gl_PointSize = uSize * aSize / -mv.z; }`
export const dotFragment = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity, uCore; varying float vA;
void main(){
  float d = length(gl_PointCoord - .5) * 2.; if (d > 1.) discard;
  float halo = pow(1. - d, 2.4), core = smoothstep(uCore, 0., d);
  gl_FragColor = vec4(mix(uColor, vec3(1.), core * .7), (halo * .7 + core * .5) * vA * uOpacity);
  #include <colorspace_fragment>
}`

/** A piece flies in from the eyes, lands on its place, then stays lit (the first uKept in aRank) or fades to a faint dot. */
export const memoryVertex = /* glsl */ `
attribute float aOrder, aRank, aSeed; uniform vec3 uSource; uniform float uClock, uTime, uSize, uKept; varying float vA;
void main(){
  float kept = clamp(uKept - aRank, 0., 1.);
  float age = uClock * 1.12 - aOrder, t = clamp(age / .12, 0., 1.), e = 1. - pow(1. - t, 3.), settled = clamp((age - .12) / .1, 0., 1.);
  vec3 start = uSource + vec3(0., (aSeed - .5) * .5, 0.);
  vec3 p = mix(start, position, e); p.y += sin(e * 3.1416) * .16;
  float twinkle = .86 + .14 * sin(uTime * 1.6 + aSeed * 40.);
  vA = smoothstep(0., .1, t) * mix(1., mix(.42, twinkle, kept), settled);
  vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * mix(.1, mix(.07, .165, kept), settled) / -mv.z;
}`
export const linkVertex = /* glsl */ `
attribute float aOrder; uniform float uClock; varying float vA;
void main(){ vA = smoothstep(.1, .16, uClock * 1.12 - aOrder); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
export const linkFragment = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity; varying float vA;
void main(){ gl_FragColor = vec4(uColor, vA * uOpacity * .62); 
  #include <colorspace_fragment>
}`

/** Book and screens end softly before they reach the page text above and below the stage. */
const stageEdge = /* glsl */ `
uniform vec3 uEdge;
float insideStage(){ return smoothstep(uEdge.x, uEdge.x + uEdge.z, gl_FragCoord.y) * (1. - smoothstep(uEdge.y - uEdge.z, uEdge.y, gl_FragCoord.y)); }`

export const phoneVertex = /* glsl */ `
varying vec2 vUv; varying vec3 vNor;
void main(){ vUv = uv; vNor = normalMatrix * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
export const phoneFragment = /* glsl */ `
uniform float uOpacity; varying vec3 vNor;
${stageEdge}
void main(){
  vec3 n = normalize(vNor);
  float rim = pow(1. - abs(n.z), 1.5), key = max(0., dot(n, normalize(vec3(-.5, .8, .4))));
  gl_FragColor = vec4(mix(vec3(.012, .02, .026), vec3(.32, .5, .56), clamp(rim * .5 + key * .35, 0., 1.)), uOpacity * insideStage());
  if (gl_FragColor.a < .004) discard;
  #include <colorspace_fragment>
}`
/** `uBar` is the share of the video already watched, or below 0 for a clip without a bar. */
export const screenFragment = /* glsl */ `
uniform sampler2D uMap; uniform float uOpacity, uLight, uBar; uniform vec3 uSize; varying vec2 vUv;
${stageEdge}
void main(){
  vec2 q = abs(vUv - .5) * uSize.xy - uSize.xy * .5 + uSize.z;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uSize.z, soft = fwidth(d);
  vec3 c = texture2D(uMap, vUv).rgb;
  if (uBar >= 0. && abs(vUv.y - .06) < .009 && abs(vUv.x - .5) < .42) c = mix(vec3(.05, .1, .12), vec3(1., .36, .2), step((vUv.x - .08) / .84, uBar));
  gl_FragColor = vec4(c * uLight, (1. - smoothstep(-soft, soft, d)) * uOpacity * insideStage());
  if (gl_FragColor.a < .004) discard;
  #include <colorspace_fragment>
}`

/** One sheet, hinged at the spine: it leaves at angle uBase and bends by uBend radians on the way to its outer edge. */
export const sheetVertex = /* glsl */ `
uniform float uBase, uBend, uLift; uniform vec2 uSheet; varying vec2 vUv; varying vec3 vNor;
void main(){
  float s = position.x + .5, a = uBase + uBend * s;
  vec2 p = abs(uBend) < .001 ? s * vec2(cos(uBase), sin(uBase)) : vec2(sin(a) - sin(uBase), cos(uBase) - cos(a)) / uBend;
  vUv = vec2(s, uv.y); vNor = normalMatrix * vec3(-sin(a), 0., cos(a));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x * uSheet.x, position.y * uSheet.y, p.y * uSheet.x + uLift, 1.);
}`
export const sheetFragment = /* glsl */ `
uniform sampler2D uFront, uBack; uniform vec3 uTint; uniform float uPlain, uOpacity; varying vec2 vUv; varying vec3 vNor;
${stageEdge}
void main(){
  vec3 n = normalize(vNor) * (gl_FrontFacing ? 1. : -1.);
  vec3 c = gl_FrontFacing ? texture2D(uFront, vUv).rgb : texture2D(uBack, vec2(1. - vUv.x, vUv.y)).rgb;
  c = mix(c, vec3(1.), uPlain) * uTint;
  c *= .42 + .62 * max(0., dot(n, normalize(vec3(-.35, .6, .75)))) + .1 * max(0., n.x);
  c *= mix(.55, 1., smoothstep(0., .17, vUv.x));
  gl_FragColor = vec4(c, uOpacity * insideStage());
  if (gl_FragColor.a < .004) discard;
  #include <colorspace_fragment>
}`

/** Pictures that fly in from the screens or the book. aKind 0 stays put, 1 falls off the brain again and again. Times are in seconds. */
export const floodVertex = /* glsl */ `
attribute vec3 aFrom, aTo; attribute float aSeed, aArrive, aKind, aTile;
uniform float uClock, uFlight, uSize, uMess, uGrid; varying vec2 vUv; varying float vA;
void main(){
  float since = uClock - aArrive, t = clamp(since / uFlight, 0., 1.), e = 1. - pow(1. - t, 3.);
  vec3 p = mix(aFrom, aTo, e); p.y += sin(e * 3.1416) * .2;
  p += uMess * e * .06 * vec3(sin(uClock * 1.7 + aSeed * 40.), cos(uClock * 2.1 + aSeed * 71.), sin(uClock * 1.3 + aSeed * 23.));
  float f = aKind * fract(max(0., since - uFlight) / 4.5);
  p += vec3(aTo.x * .3, 0., aTo.z * .25) * f; p.y += .5 * f - 3.6 * f * f;
  vA = smoothstep(0., .12, t) * (1. - smoothstep(.55, .95, f)) * mix(1., smoothstep(0., .08, f) + step(since, uFlight), aKind);
  float a = uMess * ((aSeed - .5) * 1.5 + .12 * sin(uClock * 1.9 + aSeed * 50.) + f * 2.5 * (aSeed - .5)), c = cos(a), s = sin(a);
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  mv.xy += mat2(c, s, -s, c) * position.xy * uSize * mix(.45, 1., e) * mix(1., .75 + .5 * fract(aSeed * 9.7), uMess);
  vUv = (vec2(mod(aTile, uGrid), uGrid - 1. - floor(aTile / uGrid)) + uv) / uGrid;
  gl_Position = projectionMatrix * mv;
}`
export const floodFragment = /* glsl */ `
uniform sampler2D uMap; uniform float uOpacity; varying vec2 vUv; varying float vA;
${stageEdge}
void main(){
  vec4 c = texture2D(uMap, vUv);
  gl_FragColor = vec4(c.rgb, c.a * min(vA, 1.) * uOpacity * insideStage());
  if (gl_FragColor.a < .01) discard;
  #include <colorspace_fragment>
}`
