import * as THREE from 'three';

const FULLSCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/**
 * Portal Route Transition + Selective Accent Bloom / ACES Filmic Composite Shader.
 * - Normal mode: architectural drafting-aperture warp/dissolve with crisp Debug Lime ring
 *   when transitioning between routes (`uPortalProgress` 0 -> 1, skippable on any key/click).
 * - Reduced / Calm mode: swaps cleanly to a calm 160ms linear opacity fade (zero warp, zero ring flash).
 * - Ultra/High mode: applies subtle selective bloom on high-luminance Debug Lime & world accents
 *   plus clean ACES filmic tone mapping without washing out matte concrete.
 */
const PORTAL_COMPOSITE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform sampler2D uCurrTex;
  uniform sampler2D uPrevTex;
  uniform vec2 uResolution;
  uniform float uPortalActive;
  uniform float uPortalProgress;
  uniform float uReducedMotion;
  uniform float uBloomStrength;
  uniform float uTime;
  uniform vec3 uAccentColor;
  uniform vec3 uGroundColor;

  varying vec2 vUv;

  // ACES Filmic Tone Mapping (Narkowicz fit)
  vec3 acesFilm(vec3 x) {
    float a = 2.51;
    float b = 0.03;
    float c = 2.43;
    float d = 0.59;
    float e = 0.14;
    return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
  }

  // Selective accent bloom kernel (single-pass 9-tap soft halo, thresholded cleanly)
  vec3 sampleSelectiveBloom(sampler2D tex, vec2 uv, vec2 texel) {
    vec3 accum = vec3(0.0);
    float totalW = 0.0;
    for (int x = -1; x <= 1; x++) {
      for (int y = -1; y <= 1; y++) {
        vec2 offset = vec2(float(x), float(y)) * texel * 2.6;
        vec3 s = texture2D(tex, clamp(uv + offset, 0.002, 0.998)).rgb;
        float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float sat = max(max(s.r, s.g), s.b) - min(min(s.r, s.g), s.b);
        // Only bloom deliberate high-intensity accent / emissive gameplay highlights
        float mask = smoothstep(0.68, 1.05, lum + sat * 0.25);
        float w = (x == 0 && y == 0) ? 0.28 : (x == 0 || y == 0) ? 0.12 : 0.06;
        accum += s * mask * w;
        totalW += w;
      }
    }
    return accum / max(totalW, 0.001);
  }

  // Octagonal drafting aperture SDF for crisp architectural portal edge
  float octagonSdf(vec2 p, float r) {
    vec2 ap = abs(p);
    float d = max(max(ap.x, ap.y), (ap.x + ap.y) * 0.70710678);
    return d - r;
  }

  void main() {
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));
    vec3 currColor = texture2D(uCurrTex, vUv).rgb;

    if (uBloomStrength > 0.001) {
      vec3 bloom = sampleSelectiveBloom(uCurrTex, vUv, texel);
      currColor += bloom * uBloomStrength;
    }

    vec3 outColor = currColor;

    if (uPortalActive > 0.5) {
      float p = clamp(uPortalProgress, 0.0, 1.0);

      if (uReducedMotion > 0.5) {
        // Reduced / Calm mode: clean 160ms opacity crossfade only
        vec3 prevColor = texture2D(uPrevTex, vUv).rgb;
        outColor = mix(prevColor, currColor, p);
      } else {
        // Architectural Portal Aperture Warp/Dissolve
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 centered = (vUv - 0.5) * vec2(aspect, 1.0);
        float maxR = length(vec2(aspect * 0.55, 0.55)) + 0.14;
        // Ease-in-out aperture expansion
        float eased = p * p * (3.0 - 2.0 * p);
        float radius = eased * maxR;

        float sdf = octagonSdf(centered, radius);
        float insideCurr = 1.0 - smoothstep(-0.025, 0.025, sdf);

        // Subtle radial warp strictly localized along the transition ring (zero nausea)
        float ringFactor = 1.0 - smoothstep(0.0, 0.09, abs(sdf));
        vec2 dir = length(centered) > 0.001 ? normalize(centered) : vec2(0.0);
        vec2 warpOffset = dir * ringFactor * (1.0 - p) * 0.018;

        vec3 prevWarped = texture2D(uPrevTex, clamp(vUv - warpOffset, 0.002, 0.998)).rgb;
        vec3 currWarped = texture2D(uCurrTex, clamp(vUv + warpOffset * 0.6, 0.002, 0.998)).rgb;
        if (uBloomStrength > 0.001) {
          currWarped += sampleSelectiveBloom(uCurrTex, clamp(vUv + warpOffset * 0.6, 0.002, 0.998), texel) * uBloomStrength;
        }

        // Subtle measurement grid ticks inside the transition band
        vec2 gridCoord = centered * 18.0;
        vec2 gCell = abs(fract(gridCoord - 0.5) - 0.5);
        float gridTick = 1.0 - smoothstep(0.02, 0.055, min(gCell.x, gCell.y));

        outColor = mix(prevWarped, currWarped, insideCurr);

        // Crisp 2px Debug Lime frontier ring
        float limeRing = (1.0 - smoothstep(0.002, 0.014, abs(sdf))) * sin(p * 3.14159265);
        outColor = mix(outColor, uAccentColor, clamp(limeRing * 0.85 + gridTick * ringFactor * 0.18, 0.0, 0.9));
      }
    }

    // Subtle ACES Filmic polish keeping Ink ground pure
    vec3 mapped = acesFilm(outColor * 1.04);
    outColor = mix(outColor, mapped, 0.45);

    gl_FragColor = vec4(outColor, 1.0);
  }
`;

export function createPortalCompositeMaterial(
  currTex: THREE.Texture,
  prevTex: THREE.Texture
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uCurrTex: { value: currTex },
      uPrevTex: { value: prevTex },
      uResolution: { value: new THREE.Vector2(1280, 720) },
      uPortalActive: { value: 0 },
      uPortalProgress: { value: 1 },
      uReducedMotion: { value: 0 },
      uBloomStrength: { value: 0 },
      uTime: { value: 0 },
      uAccentColor: { value: new THREE.Color('#C6F432') },
      uGroundColor: { value: new THREE.Color('#0C0D10') },
    },
    vertexShader: FULLSCREEN_VERTEX,
    fragmentShader: PORTAL_COMPOSITE_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
}
