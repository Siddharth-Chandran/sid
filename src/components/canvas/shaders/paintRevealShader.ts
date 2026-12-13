import * as THREE from 'three';

export interface WorldPaletteColors {
  surface: string;
  primary: string;
  secondary: string;
  ink: string;
}

/**
 * Spatial bounds covering the full Overworld spline footprint in world meters.
 * X: [-32, +32] (64m), Z: [-124, +24] (148m)
 */
export const OVERWORLD_PAINT_BOUNDS = {
  minX: -32,
  maxX: 32,
  minZ: -124,
  maxZ: 24,
  width: 64,
  depth: 148,
} as const;

export function createPaintBoundsVector(): THREE.Vector4 {
  return new THREE.Vector4(
    OVERWORLD_PAINT_BOUNDS.minX,
    OVERWORLD_PAINT_BOUNDS.minZ,
    1 / OVERWORLD_PAINT_BOUNDS.width,
    1 / OVERWORLD_PAINT_BOUNDS.depth
  );
}

/**
 * Persistent Spatial Paint-Reveal Buffer (Interpretation A — DESIGN.md §4.3).
 * Accumulates visited world coordinates in an R8/RGBA DataTexture with zero
 * per-frame heap allocations. Painted regions persist for the session.
 */
export class SpatialPaintMaskBuffer {
  public readonly width: number;
  public readonly height: number;
  public readonly data: Uint8Array;
  public readonly texture: THREE.DataTexture;
  private readonly minX = OVERWORLD_PAINT_BOUNDS.minX;
  private readonly minZ = OVERWORLD_PAINT_BOUNDS.minZ;
  private readonly invWidth = 1 / OVERWORLD_PAINT_BOUNDS.width;
  private readonly invDepth = 1 / OVERWORLD_PAINT_BOUNDS.depth;

  constructor(size = 256) {
    this.width = size;
    this.height = size;
    // Use RGBAFormat for universal WebGL1/WebGL2 compatibility with zero row-alignment quirks
    this.data = new Uint8Array(size * size * 4);
    this.texture = new THREE.DataTexture(
      this.data,
      size,
      size,
      THREE.RGBAFormat,
      THREE.UnsignedByteType
    );
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = THREE.ClampToEdgeWrapping;
    this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.generateMipmaps = false;
    this.texture.needsUpdate = true;
  }

  /**
   * Stamp a smooth radial brush at world coordinates (worldX, worldZ).
   * Strictly zero heap allocations; returns true if any texel increased.
   */
  public stampWorld(worldX: number, worldZ: number, radiusMeters: number, strength = 1.0): boolean {
    const u = (worldX - this.minX) * this.invWidth;
    const v = (worldZ - this.minZ) * this.invDepth;
    if (u < -0.15 || u > 1.15 || v < -0.15 || v > 1.15) return false;

    const cx = u * (this.width - 1);
    const cy = v * (this.height - 1);
    const rx = Math.max(1, radiusMeters * this.invWidth * this.width);
    const ry = Math.max(1, radiusMeters * this.invDepth * this.height);

    const x0 = Math.max(0, Math.floor(cx - rx));
    const x1 = Math.min(this.width - 1, Math.ceil(cx + rx));
    const y0 = Math.max(0, Math.floor(cy - ry));
    const y1 = Math.min(this.height - 1, Math.ceil(cy + ry));

    const invRx = 1 / rx;
    const invRy = 1 / ry;
    const maxVal = Math.min(255, Math.round(strength * 255));
    let dirty = false;

    for (let y = y0; y <= y1; y += 1) {
      const dy = (y - cy) * invRy;
      const dy2 = dy * dy;
      const rowOffset = y * this.width;
      for (let x = x0; x <= x1; x += 1) {
        const dx = (x - cx) * invRx;
        const d2 = dx * dx + dy2;
        if (d2 >= 1.0) continue;

        // Smooth cubic falloff so wavefront edge reads cleanly
        const t = 1.0 - Math.sqrt(d2);
        const smooth = t * t * (3.0 - 2.0 * t);
        const val = Math.round(smooth * maxVal);
        const idx = (rowOffset + x) * 4;
        const prev = this.data[idx] ?? 0;
        if (val > prev) {
          this.data[idx] = val;
          this.data[idx + 1] = val;
          this.data[idx + 2] = val;
          this.data[idx + 3] = 255;
          dirty = true;
        }
      }
    }

    if (dirty) {
      this.texture.needsUpdate = true;
    }
    return dirty;
  }

  public clear(): void {
    this.data.fill(0);
    this.texture.needsUpdate = true;
  }

  public dispose(): void {
    this.texture.dispose();
  }
}

export interface PaintRevealMaterialOptions {
  palette: WorldPaletteColors;
  role: 'surface' | 'primary' | 'secondary' | 'ink';
  paintMaskTexture: THREE.Texture;
  paintBounds: THREE.Vector4;
  zoneCenter: THREE.Vector3;
  emissiveBoost?: number;
}

const PAINT_REVEAL_VERTEX = /* glsl */ `
  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewPos;

  void main() {
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    vWorldNormal = normalize(mat3(modelMatrix) * normal);

    vec4 mvPos = viewMatrix * worldPos;
    vViewPos = -mvPos.xyz;
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PAINT_REVEAL_FRAGMENT = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec3 uClayColor;
  uniform vec3 uClayGridColor;
  uniform vec3 uTargetColor;
  uniform vec3 uSecondaryColor;
  uniform vec3 uAccentColor;
  uniform vec3 uOutlineColor;
  uniform vec3 uLightDir;
  uniform sampler2D uPaintMask;
  uniform vec4 uPaintBounds;
  uniform vec3 uZoneCenter;
  uniform vec3 uCapsulePos;
  uniform float uZoneReveal;
  uniform float uHovered;
  uniform float uCalmMode;
  uniform float uLowTier;
  uniform float uEmissiveBoost;
  uniform vec3 uFogColor;
  uniform float uFogNear;
  uniform float uFogFar;

  varying vec3 vWorldPos;
  varying vec3 vWorldNormal;
  varying vec3 vViewPos;

  float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.53);
    return fract(p.x * p.y);
  }

  float noise2(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float triplanarGrid(vec3 pos, vec3 n) {
    vec3 w = abs(n);
    w = w / max(w.x + w.y + w.z, 0.001);
    vec2 gx = abs(fract(pos.yz - 0.5) - 0.5) / max(fwidth(pos.yz), vec2(0.001));
    vec2 gy = abs(fract(pos.xz - 0.5) - 0.5) / max(fwidth(pos.xz), vec2(0.001));
    vec2 gz = abs(fract(pos.xy - 0.5) - 0.5) / max(fwidth(pos.xy), vec2(0.001));
    float lx = 1.0 - smoothstep(0.55, 1.35, min(gx.x, gx.y));
    float ly = 1.0 - smoothstep(0.55, 1.35, min(gy.x, gy.y));
    float lz = 1.0 - smoothstep(0.55, 1.35, min(gz.x, gz.y));
    return lx * w.x + ly * w.y + lz * w.z;
  }

  void main() {
    vec3 N = normalize(vWorldNormal);
    vec3 V = normalize(vViewPos);
    vec3 L = normalize(uLightDir);

    // Tactile matte clay-concrete shading (blockout base state)
    float ndl = max(dot(N, L), 0.0);
    float fill = max(dot(N, normalize(vec3(-0.6, 0.4, -0.5))), 0.0) * 0.28;
    float hemi = N.y * 0.5 + 0.5;
    float lighting = 0.44 + 0.52 * ndl + fill + 0.12 * hemi;

    float grain = uLowTier < 0.5 ? (noise2(vWorldPos.xz * 4.0 + vWorldPos.y * 3.0) - 0.5) * 0.06 : 0.0;
    vec3 claySurface = uClayColor * lighting + vec3(grain);

    // 1.0 m triplanar measurement grid baked subtly onto unvisited gray-box
    float grid = uLowTier < 0.5 ? triplanarGrid(vWorldPos, N) : 0.0;
    claySurface = mix(claySurface, uClayGridColor, grid * 0.24);

    // Textured 4-color world pass surface
    vec3 paintedSurface = uTargetColor * (0.48 + 0.52 * ndl + fill * 0.9);
    // Subtle stylized top-plane bounce from secondary palette tone
    paintedSurface += uSecondaryColor * (0.05 * hemi);
    // Optional controlled emissive glow on hero gameplay primitives (blooms subtly on High/Ultra)
    paintedSurface += uTargetColor * uEmissiveBoost;

    // Compute persistent spatial paint-reveal factor
    float rawMask = uZoneReveal;
    if (uLowTier < 0.5) {
      vec2 paintUv = vec2(
        (vWorldPos.x - uPaintBounds.x) * uPaintBounds.z,
        (vWorldPos.z - uPaintBounds.y) * uPaintBounds.w
      );
      float inBounds =
        step(0.0, paintUv.x) * step(paintUv.x, 1.0) *
        step(0.0, paintUv.y) * step(paintUv.y, 1.0);
      float texMask = texture2D(uPaintMask, clamp(paintUv, 0.001, 0.999)).r * inBounds;
      // Radial zone flood + persistent brush mask
      float radialFromZone = smoothstep(7.2, 1.2, length(vWorldPos.xz - uZoneCenter.xz)) * uZoneReveal;
      rawMask = max(texMask, max(radialFromZone, uZoneReveal * 0.96));
    } else {
      // Lightweight Low-tier radial fallback around capsule + zone reveal
      float capProx = smoothstep(8.5, 2.5, length(vWorldPos.xz - uCapsulePos.xz));
      rawMask = max(uZoneReveal, capProx);
    }

    vec3 finalColor;
    if (uCalmMode > 0.5) {
      // Calm mode: instant clean static swap, zero animated wavefront
      float staticMix = step(0.42, rawMask);
      finalColor = mix(claySurface, paintedSurface, staticMix);
    } else {
      // Noise-perturbed ~0.15m Debug Lime reveal wavefront
      float edgeN = uLowTier < 0.5
        ? (noise2(vWorldPos.xz * 1.45 + vec2(0.0, vWorldPos.y * 1.2)) - 0.5) * 0.16
        : 0.0;
      float m = clamp(rawMask + edgeN * step(0.03, rawMask) * (1.0 - step(0.97, rawMask)), 0.0, 1.0);
      float paintBlend = smoothstep(0.32, 0.58, m);
      float wavefront = smoothstep(0.20, 0.42, m) * (1.0 - smoothstep(0.46, 0.72, m));

      finalColor = mix(claySurface, paintedSurface, paintBlend);
      finalColor = mix(finalColor, uAccentColor * 1.15, wavefront * 0.85);
    }

    // Crisp silhouette & crease outline (shifts to Debug Lime when hovered/targeted)
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);
    float crease = clamp(length(fwidth(N)) * 1.65, 0.0, 1.0);
    float outlineStrength = clamp(max(fresnel * 0.72, crease * 0.6), 0.0, 1.0);

    vec3 edgeCol = mix(uOutlineColor, uAccentColor, uHovered);
    float edgeWeight = mix(0.62, 0.92, uHovered);
    finalColor = mix(finalColor, edgeCol, outlineStrength * edgeWeight);

    // Distance fog blend into Ink ground
    float viewDist = length(vViewPos);
    float fogFactor = smoothstep(uFogNear, uFogFar, viewDist);
    finalColor = mix(finalColor, uFogColor, fogFactor);

    gl_FragColor = vec4(finalColor, 1.0);
  }
`;

export function createPaintRevealMaterial(
  options: PaintRevealMaterialOptions
): THREE.ShaderMaterial {
  const { palette, role, paintMaskTexture, paintBounds, zoneCenter, emissiveBoost = 0 } = options;

  const targetHex = palette[role];
  const clayStep =
    role === 'surface'
      ? '#262932'
      : role === 'primary'
        ? '#3A3F4B'
        : role === 'secondary'
          ? '#323642'
          : '#494F5E';

  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uClayColor: { value: new THREE.Color(clayStep) },
      uClayGridColor: { value: new THREE.Color('#8A8F98') },
      uTargetColor: { value: new THREE.Color(targetHex) },
      uSecondaryColor: { value: new THREE.Color(palette.secondary) },
      uAccentColor: { value: new THREE.Color('#C6F432') },
      uOutlineColor: { value: new THREE.Color('#0C0D10') },
      uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.35).normalize() },
      uPaintMask: { value: paintMaskTexture },
      uPaintBounds: { value: paintBounds.clone() },
      uZoneCenter: { value: zoneCenter.clone() },
      uCapsulePos: { value: new THREE.Vector3(0, 0, 10) },
      uZoneReveal: { value: 0 },
      uHovered: { value: 0 },
      uCalmMode: { value: 0 },
      uLowTier: { value: 0 },
      uEmissiveBoost: { value: emissiveBoost },
      uFogColor: { value: new THREE.Color('#0C0D10') },
      uFogNear: { value: 26 },
      uFogFar: { value: 92 },
    },
    vertexShader: PAINT_REVEAL_VERTEX,
    fragmentShader: PAINT_REVEAL_FRAGMENT,
  });
}
