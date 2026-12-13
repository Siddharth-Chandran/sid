import * as THREE from 'three';

export interface ClayConcreteUniforms {
  [uniform: string]: THREE.IUniform<unknown>;
  uTime: THREE.IUniform<number>;
  uBaseColor: THREE.IUniform<THREE.Color>;
  uElevatedColor: THREE.IUniform<THREE.Color>;
  uGridColor: THREE.IUniform<THREE.Color>;
  uOutlineColor: THREE.IUniform<THREE.Color>;
  uAccentColor: THREE.IUniform<THREE.Color>;
  uLightDir: THREE.IUniform<THREE.Vector3>;
  uPaintMask: THREE.IUniform<THREE.Texture>;
  uPaintBounds: THREE.IUniform<THREE.Vector4>; // (minX, minZ, invWidth, invDepth)
  uCapsulePos: THREE.IUniform<THREE.Vector3>;
  uPointerPos: THREE.IUniform<THREE.Vector3>;
  uPointerActive: THREE.IUniform<number>;
  uCalmMode: THREE.IUniform<number>;
  uLowTier: THREE.IUniform<number>;
  uFogColor: THREE.IUniform<THREE.Color>;
  uFogNear: THREE.IUniform<number>;
  uFogFar: THREE.IUniform<number>;
}

const CLAY_CONCRETE_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewPos;

  void main() {
    vec4 worldPosition = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPosition.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);

    vec4 mvPosition = viewMatrix * worldPosition;
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const CLAY_CONCRETE_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uBaseColor;
  uniform vec3 uElevatedColor;
  uniform vec3 uGridColor;
  uniform vec3 uOutlineColor;
  uniform vec3 uAccentColor;
  uniform vec3 uLightDir;
  uniform sampler2D uPaintMask;
  uniform vec4 uPaintBounds;
  uniform vec3 uCapsulePos;
  uniform vec3 uPointerPos;
  uniform float uPointerActive;
  uniform float uCalmMode;
  uniform float uLowTier;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewPos;

  // Compact deterministic hash for fine matte plaster/clay grain
  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  // Screen-space anti-aliased grid line factor at a given world spacing
  float gridLine(vec2 coord, float spacing, float thickness) {
    vec2 scaled = coord / spacing;
    vec2 grid = abs(fract(scaled - 0.5) - 0.5) / max(fwidth(scaled), vec2(0.0005));
    float line = min(grid.x, grid.y);
    return 1.0 - smoothstep(thickness * 0.5, thickness * 1.4, line);
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewPos);
    vec3 L = normalize(uLightDir);

    // Matte clay-concrete directional + hemisphere lighting (roughness ~0.90)
    float ndl = max(dot(N, L), 0.0);
    float hemi = N.y * 0.5 + 0.5;
    vec3 litBase = mix(uBaseColor, uElevatedColor, 0.25 + 0.55 * hemi);
    float diffuse = 0.52 + 0.48 * ndl;

    // Fine matte plaster grain noise (bypassed on Low tier for ALU savings)
    float grain = 0.0;
    if (uLowTier < 0.5) {
      float n1 = valueNoise(vWorldPos.xz * 2.4 + vWorldPos.y * 1.7);
      float n2 = valueNoise(vWorldPos.xz * 9.5);
      grain = (n1 * 0.65 + n2 * 0.35 - 0.5) * 0.065;
    }

    vec3 color = litBase * diffuse + vec3(grain);

    // 1.0 m major / 0.5 m minor world measurement grid on horizontal surfaces
    float upMask = smoothstep(0.55, 0.9, abs(N.y));
    float majorGrid = gridLine(vWorldPos.xz, 1.0, 1.15);
    float minorGrid = uLowTier < 0.5 ? gridLine(vWorldPos.xz, 0.5, 0.75) : 0.0;
    float macroGrid = gridLine(vWorldPos.xz, 8.0, 1.6);

    float gridFactor = upMask * (majorGrid * 0.22 + minorGrid * 0.08 + macroGrid * 0.28);
    color = mix(color, uGridColor, clamp(gridFactor, 0.0, 0.55));

    // Sample persistent spatial paint mask for ground reveal tint & Debug Lime frontier
    vec2 paintUv = vec2(
      (vWorldPos.x - uPaintBounds.x) * uPaintBounds.z,
      (vWorldPos.z - uPaintBounds.y) * uPaintBounds.w
    );
    float inBounds =
      step(0.0, paintUv.x) * step(paintUv.x, 1.0) *
      step(0.0, paintUv.y) * step(paintUv.y, 1.0);

    float maskSample = 0.0;
    if (uLowTier < 0.5) {
      maskSample = texture2D(uPaintMask, clamp(paintUv, 0.001, 0.999)).r * inBounds;
    } else {
      float distCap = length(vWorldPos.xz - uCapsulePos.xz);
      maskSample = smoothstep(10.0, 3.5, distCap);
    }

    // Subtle spatial paint tint on painted ground tiles + crisp wavefront edge
    if (uCalmMode < 0.5) {
      float edgeNoise = uLowTier < 0.5 ? (valueNoise(vWorldPos.xz * 0.85) - 0.5) * 0.14 : 0.0;
      float m = clamp(maskSample + edgeNoise * step(0.02, maskSample), 0.0, 1.0);
      float wave = smoothstep(0.16, 0.38, m) * (1.0 - smoothstep(0.42, 0.68, m));
      color = mix(color, color * 1.12 + uAccentColor * 0.045, smoothstep(0.45, 0.85, m));
      color = mix(color, uAccentColor, wave * 0.55);
    } else {
      color = mix(color, color * 1.08 + uAccentColor * 0.03, smoothstep(0.45, 0.55, maskSample));
    }

    // Live measurement reticle ring around player capsule & ground pointer
    float capDist = length(vWorldPos.xz - uCapsulePos.xz);
    float capRing = upMask * (1.0 - smoothstep(0.04, 0.14, abs(capDist - 1.15)));
    color = mix(color, uAccentColor, capRing * 0.62);

    if (uPointerActive > 0.5) {
      float ptrDist = length(vWorldPos.xz - uPointerPos.xz);
      float ptrRing = upMask * (1.0 - smoothstep(0.03, 0.10, abs(ptrDist - 0.55)));
      color = mix(color, uAccentColor, ptrRing * 0.42);
    }

    // Crisp edge-outline readability on structural geometry silhouettes
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);
    float normalCrease = clamp(length(fwidth(N)) * 1.8, 0.0, 1.0);
    float edgeMask = clamp(max(fresnel * 0.65, normalCrease * 0.55) * (1.0 - upMask * 0.75), 0.0, 1.0);
    color = mix(color, uOutlineColor, edgeMask * 0.72);

    // Distance atmospheric falloff into Ink ground (#0C0D10)
    float viewDist = length(vViewPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, viewDist);
    color = mix(color, uFogColor, fogFactor);

    gl_FragColor = vec4(color, 1.0);
  }
`;

export function createClayConcreteGroundMaterial(
  paintMaskTexture: THREE.Texture,
  paintBounds: THREE.Vector4
): THREE.ShaderMaterial {
  const uniforms: ClayConcreteUniforms = {
    uTime: { value: 0 },
    uBaseColor: { value: new THREE.Color('#1A1C22') },
    uElevatedColor: { value: new THREE.Color('#2A2D36') },
    uGridColor: { value: new THREE.Color('#8A8F98') },
    uOutlineColor: { value: new THREE.Color('#0C0D10') },
    uAccentColor: { value: new THREE.Color('#C6F432') },
    uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.35).normalize() },
    uPaintMask: { value: paintMaskTexture },
    uPaintBounds: { value: paintBounds.clone() },
    uCapsulePos: { value: new THREE.Vector3(0, 0, 10) },
    uPointerPos: { value: new THREE.Vector3(0, 0, 0) },
    uPointerActive: { value: 0 },
    uCalmMode: { value: 0 },
    uLowTier: { value: 0 },
    uFogColor: { value: new THREE.Color('#0C0D10') },
    uFogNear: { value: 26 },
    uFogFar: { value: 92 },
  };

  return new THREE.ShaderMaterial({
    uniforms,
    vertexShader: CLAY_CONCRETE_VERTEX,
    fragmentShader: CLAY_CONCRETE_FRAGMENT,
  });
}
