'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import {
  clamp,
  createGamepadSnapshot,
  drawDraftingGrid,
  getToyDpr,
  readGamepadInto,
} from './toyUtils';

interface Enemy {
  id: number;
  x: number;
  y: number;
  baseX: number;
  baseY: number;
  vx: number;
  r: number;
  hp: number;
  maxHp: number;
  aggroRadius: number;
  hitFlash: number;
  respawnTimer: number;
}

interface Projectile {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  bouncesLeft: number;
  chainCount: number;
  hasSplit: boolean;
  pierceShield: boolean;
  trailX: Float32Array;
  trailY: Float32Array;
  trailLen: number;
}

interface FloatingNum {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
}

interface ArcFlash {
  active: boolean;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
}

interface UpgradeCard {
  id: string;
  title: string;
  tag: string;
  detail: string;
  apply: (mods: RunMods) => void;
}

interface RunMods {
  bonusBounces: number;
  arcSplit: boolean;
  phasePiercer: boolean;
  chainStepBonus: number;
  baseDamage: number;
}

const UPGRADE_POOL: UpgradeCard[] = [
  {
    id: 'ricochet-2',
    title: '+2 Ricochet',
    tag: 'CHAIN',
    detail: 'Adds +2 wall & target bounces per throw.',
    apply: (m) => {
      m.bonusBounces += 2;
    },
  },
  {
    id: 'arc-split',
    title: 'Arc Split',
    tag: 'MULTI',
    detail: 'First enemy hit splits disc into two 28° arc vectors.',
    apply: (m) => {
      m.arcSplit = true;
    },
  },
  {
    id: 'phase-piercer',
    title: 'Static Shield',
    tag: 'BOSS',
    detail: 'Bypasses boss shields & adds +35% Boss Core damage.',
    apply: (m) => {
      m.phasePiercer = true;
    },
  },
  {
    id: 'chain-surge',
    title: 'Chain Surge',
    tag: 'MULT',
    detail: 'Chain multiplier steps +0.35x per bounce instead of +0.25x.',
    apply: (m) => {
      m.chainStepBonus += 0.1;
    },
  },
  {
    id: 'heavy-disc',
    title: 'Basalt Core',
    tag: 'DMG',
    detail: 'Increases base throw impact from 24 to 34.',
    apply: (m) => {
      m.baseDamage += 10;
    },
  },
];

const ARENA_W = 720;
const ARENA_H = 380;
const THROWER_X = ARENA_W / 2;
const THROWER_Y = ARENA_H - 36;
const BOSS_X = ARENA_W / 2;
const BOSS_Y = 66;
const BOSS_MAX_HP = 600;
const MAX_PROJS = 12;
const MAX_FLOATS = 24;
const MAX_ARCS = 16;
const TRAIL_PTS = 14;

export function ThunderWarriorToy({
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [hud, setHud] = useState({
    bossHp: BOSS_MAX_HP,
    bossPhase: 1 as 1 | 2 | 3,
    bossCleared: false,
    throwsUntilRoulette: 3,
    bestChain: 0,
    lastDamage: 0,
    totalThrows: 0,
    activeUpgrades: [] as string[],
  });

  const [rouletteCards, setRouletteCards] = useState<UpgradeCard[] | null>(null);
  const [selectedCardIdx, setSelectedCardIdx] = useState(0);

  const interactedRef = useRef(false);
  const notifyInteract = useCallback(() => {
    if (!interactedRef.current) {
      interactedRef.current = true;
    }
    onInteract();
  }, [onInteract]);

  // Mutable simulation state (zero allocations inside RAF loop)
  const simRef = useRef({
    time: 0,
    aimAngle: -Math.PI / 2,
    isDragging: false,
    dragStartX: THROWER_X,
    dragStartY: THROWER_Y,
    dragCurX: THROWER_X,
    dragCurY: THROWER_Y - 80,
    bossHp: BOSS_MAX_HP,
    bossPhase: 1 as 1 | 2 | 3,
    bossShieldAngle: 0,
    bossHitFlash: 0,
    overloadPulse: 0,
    throwsSinceRoulette: 0,
    firstRouletteDone: false,
    bestChain: 0,
    lastDamage: 0,
    totalThrows: 0,
    mods: {
      bonusBounces: 0,
      arcSplit: false,
      phasePiercer: false,
      chainStepBonus: 0,
      baseDamage: 24,
    } as RunMods,
    activeUpgradeTitles: [] as string[],
    enemies: [
      { id: 1, x: 160, y: 150, baseX: 160, baseY: 150, vx: 36, r: 17, hp: 50, maxHp: 50, aggroRadius: 72, hitFlash: 0, respawnTimer: 0 },
      { id: 2, x: 265, y: 215, baseX: 265, baseY: 215, vx: -42, r: 16, hp: 50, maxHp: 50, aggroRadius: 68, hitFlash: 0, respawnTimer: 0 },
      { id: 3, x: 455, y: 215, baseX: 455, baseY: 215, vx: 42, r: 16, hp: 50, maxHp: 50, aggroRadius: 68, hitFlash: 0, respawnTimer: 0 },
      { id: 4, x: 560, y: 150, baseX: 560, baseY: 150, vx: -36, r: 17, hp: 50, maxHp: 50, aggroRadius: 72, hitFlash: 0, respawnTimer: 0 },
      { id: 5, x: 360, y: 168, baseX: 360, baseY: 168, vx: 52, r: 15, hp: 40, maxHp: 40, aggroRadius: 64, hitFlash: 0, respawnTimer: 0 },
    ] as Enemy[],
    projs: Array.from({ length: MAX_PROJS }, (): Projectile => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      bouncesLeft: 0,
      chainCount: 0,
      hasSplit: false,
      pierceShield: false,
      trailX: new Float32Array(TRAIL_PTS),
      trailY: new Float32Array(TRAIL_PTS),
      trailLen: 0,
    })),
    floats: Array.from({ length: MAX_FLOATS }, (): FloatingNum => ({
      active: false,
      x: 0,
      y: 0,
      vy: -26,
      text: '',
      color: '#F5A623',
      life: 0,
    })),
    arcs: Array.from({ length: MAX_ARCS }, (): ArcFlash => ({
      active: false,
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      life: 0,
    })),
    keys: { left: false, right: false },
    gp: createGamepadSnapshot(),
    prevGpSouth: false,
    prevGpLb: false,
    prevGpRb: false,
  });

  const syncHud = useCallback(() => {
    const s = simRef.current;
    setHud({
      bossHp: Math.max(0, Math.round(s.bossHp)),
      bossPhase: s.bossPhase,
      bossCleared: s.bossHp <= 0,
      throwsUntilRoulette: Math.max(0, 3 - s.throwsSinceRoulette),
      bestChain: s.bestChain,
      lastDamage: Math.round(s.lastDamage),
      totalThrows: s.totalThrows,
      activeUpgrades: [...s.activeUpgradeTitles],
    });
  }, []);

  const dealRoulette = useCallback(() => {
    const s = simRef.current;
    if (!s.firstRouletteDone) {
      s.firstRouletteDone = true;
      setRouletteCards([UPGRADE_POOL[0]!, UPGRADE_POOL[1]!, UPGRADE_POOL[2]!]);
      setSelectedCardIdx(0);
      return;
    }
    const shuffled = [...UPGRADE_POOL];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = shuffled[i]!;
      shuffled[i] = shuffled[j]!;
      shuffled[j] = tmp;
    }
    setRouletteCards(shuffled.slice(0, 3));
    setSelectedCardIdx(0);
  }, []);

  const applyCard = useCallback(
    (card: UpgradeCard) => {
      const s = simRef.current;
      card.apply(s.mods);
      s.activeUpgradeTitles = [...s.activeUpgradeTitles.slice(-4), card.title];
      s.throwsSinceRoulette = 0;
      setRouletteCards(null);
      notifyInteract();
      syncHud();
    },
    [notifyInteract, syncHud]
  );

  const spawnProjectile = useCallback(
    (x: number, y: number, angle: number, speed: number, isSplit = false, chainStart = 0) => {
      const s = simRef.current;
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (p && !p.active) {
          p.active = true;
          p.x = x;
          p.y = y;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed;
          p.bouncesLeft = (isSplit ? 3 : 4) + s.mods.bonusBounces;
          p.chainCount = chainStart;
          p.hasSplit = isSplit;
          p.pierceShield = s.mods.phasePiercer;
          p.trailX[0] = x;
          p.trailY[0] = y;
          p.trailLen = 1;
          return;
        }
      }
    },
    []
  );

  const fireThrow = useCallback(
    (angle: number) => {
      const s = simRef.current;
      const clampedAngle = clamp(angle, -Math.PI + 0.16, -0.16);
      s.aimAngle = clampedAngle;
      spawnProjectile(THROWER_X, THROWER_Y - 12, clampedAngle, 460, false, 0);
      s.totalThrows += 1;
      s.throwsSinceRoulette += 1;
      notifyInteract();

      if (s.throwsSinceRoulette >= 3 && s.bossHp > 0) {
        s.throwsSinceRoulette = 0;
        dealRoulette();
      }
      syncHud();
    },
    [dealRoulette, notifyInteract, spawnProjectile, syncHud]
  );

  const resetRun = useCallback(() => {
    const s = simRef.current;
    s.bossHp = BOSS_MAX_HP;
    s.bossPhase = 1;
    s.throwsSinceRoulette = 0;
    s.bestChain = 0;
    s.lastDamage = 0;
    s.totalThrows = 0;
    s.mods = {
      bonusBounces: 0,
      arcSplit: false,
      phasePiercer: false,
      chainStepBonus: 0,
      baseDamage: 24,
    };
    s.activeUpgradeTitles = [];
    for (const p of s.projs) p.active = false;
    for (const f of s.floats) f.active = false;
    for (const a of s.arcs) a.active = false;
    for (const e of s.enemies) {
      e.hp = e.maxHp;
      e.x = e.baseX;
      e.y = e.baseY;
      e.respawnTimer = 0;
    }
    setRouletteCards(null);
    syncHud();
  }, [syncHud]);

  // Keyboard controls when toy container or document receives keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const s = simRef.current;
      const k = e.key.toLowerCase();

      if (rouletteCards) {
        if (k === 'q') {
          if (rouletteCards[0]) applyCard(rouletteCards[0]);
          return;
        }
        if (k === 'w') {
          if (rouletteCards[1]) applyCard(rouletteCards[1]);
          return;
        }
        if (k === 'e') {
          if (rouletteCards[2]) applyCard(rouletteCards[2]);
          return;
        }
      }

      if (k === 'arrowleft' || k === 'a') {
        s.keys.left = true;
      } else if (k === 'arrowright' || k === 'd') {
        s.keys.right = true;
      } else if (k === ' ' && containerRef.current?.contains(document.activeElement)) {
        e.preventDefault();
        fireThrow(s.aimAngle);
      } else if (k === 'r' && containerRef.current?.contains(document.activeElement)) {
        resetRun();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const s = simRef.current;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') s.keys.left = false;
      if (k === 'arrowright' || k === 'd') s.keys.right = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [applyCard, fireThrow, resetRun, rouletteCards]);

  // Main animation & physics loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;

    const spawnFloat = (x: number, y: number, text: string, color: string) => {
      const s = simRef.current;
      for (let i = 0; i < MAX_FLOATS; i += 1) {
        const fl = s.floats[i];
        if (fl && !fl.active) {
          fl.active = true;
          fl.x = x;
          fl.y = y;
          fl.vy = -28;
          fl.text = text;
          fl.color = color;
          fl.life = 0.85;
          return;
        }
      }
    };

    const spawnArc = (x1: number, y1: number, x2: number, y2: number) => {
      if (calmMode) return;
      const s = simRef.current;
      for (let i = 0; i < MAX_ARCS; i += 1) {
        const a = s.arcs[i];
        if (a && !a.active) {
          a.active = true;
          a.x1 = x1;
          a.y1 = y1;
          a.x2 = x2;
          a.y2 = y2;
          a.life = 0.22;
          return;
        }
      }
    };

    const step = (now: number) => {
      rafId = window.requestAnimationFrame(step);
      if (document.hidden) {
        lastTs = now;
        return;
      }

      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const s = simRef.current;
      s.time += dt;

      // Keyboard & Gamepad aim
      if (s.keys.left) s.aimAngle = clamp(s.aimAngle - 1.9 * dt, -Math.PI + 0.16, -0.16);
      if (s.keys.right) s.aimAngle = clamp(s.aimAngle + 1.9 * dt, -Math.PI + 0.16, -0.16);

      if (readGamepadInto(s.gp, 0)) {
        if (s.gp.lx !== 0) {
          s.aimAngle = clamp(s.aimAngle + s.gp.lx * 2.1 * dt, -Math.PI + 0.16, -0.16);
        }
        if (s.gp.south && !s.prevGpSouth) {
          fireThrow(s.aimAngle);
        }
        s.prevGpSouth = s.gp.south;
        s.prevGpLb = s.gp.lb;
        s.prevGpRb = s.gp.rb;
      }

      // Boss phase evaluation
      const hpRatio = s.bossHp / BOSS_MAX_HP;
      const nextPhase: 1 | 2 | 3 = hpRatio > 0.66 ? 1 : hpRatio > 0.33 ? 2 : 3;
      if (nextPhase !== s.bossPhase) {
        s.bossPhase = nextPhase;
        spawnFloat(
          BOSS_X,
          BOSS_Y + 42,
          nextPhase === 2 ? 'PHASE 2: DEFLECTORS ONLINE' : 'PHASE 3: OVERLOAD RING (2x)',
          '#C6F432'
        );
        syncHud();
      }

      const shieldSpeed = s.bossPhase === 1 ? 1.1 : s.bossPhase === 2 ? 1.7 : 2.3;
      if (!calmMode) {
        s.bossShieldAngle += shieldSpeed * dt;
        s.overloadPulse = (s.overloadPulse + dt * 0.45) % 1;
      } else {
        s.bossShieldAngle += shieldSpeed * dt * 0.35;
      }
      if (s.bossHitFlash > 0) s.bossHitFlash = Math.max(0, s.bossHitFlash - dt);

      // Update enemies
      const strafeMult = s.bossPhase === 1 ? 1 : s.bossPhase === 2 ? 1.45 : 1.75;
      for (let i = 0; i < s.enemies.length; i += 1) {
        const e = s.enemies[i];
        if (!e) continue;
        if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
        if (e.hp <= 0) {
          e.respawnTimer -= dt;
          if (e.respawnTimer <= 0) {
            e.hp = e.maxHp;
          }
          continue;
        }
        e.x += e.vx * strafeMult * dt * (calmMode ? 0.5 : 1);
        if (Math.abs(e.x - e.baseX) > 64) {
          e.vx *= -1;
          e.x = clamp(e.x, e.baseX - 64, e.baseX + 64);
        }
      }

      // Phase 2+ deflector barriers (2 horizontal angled bumpers mid-arena)
      const deflectorsActive = s.bossPhase >= 2;
      const defLeft = { x: 175, y: 256, w: 96, h: 12 };
      const defRight = { x: ARENA_W - 175 - 96, y: 256, w: 96, h: 12 };

      // Update projectiles
      let hudDirty = false;
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (!p || !p.active) continue;

        const prevX = p.x;
        const prevY = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;

        // Trail update (shift without allocation)
        if (p.trailLen < TRAIL_PTS) {
          p.trailX[p.trailLen] = p.x;
          p.trailY[p.trailLen] = p.y;
          p.trailLen += 1;
        } else {
          for (let t = 0; t < TRAIL_PTS - 1; t += 1) {
            p.trailX[t] = p.trailX[t + 1] ?? p.x;
            p.trailY[t] = p.trailY[t + 1] ?? p.y;
          }
          p.trailX[TRAIL_PTS - 1] = p.x;
          p.trailY[TRAIL_PTS - 1] = p.y;
        }

        // Wall reflections
        let wallHit = false;
        if (p.x < 14) {
          p.x = 14;
          p.vx = Math.abs(p.vx);
          wallHit = true;
        } else if (p.x > ARENA_W - 14) {
          p.x = ARENA_W - 14;
          p.vx = -Math.abs(p.vx);
          wallHit = true;
        }
        if (p.y < 14) {
          p.y = 14;
          p.vy = Math.abs(p.vy);
          wallHit = true;
        } else if (p.y > ARENA_H - 12) {
          p.active = false;
          continue;
        }

        if (wallHit) {
          p.bouncesLeft -= 1;
          if (p.bouncesLeft < 0) {
            p.active = false;
            continue;
          }
        }

        // Phase 2 deflector collision
        if (deflectorsActive) {
          for (let d = 0; d < 2; d += 1) {
            const box = d === 0 ? defLeft : defRight;
            if (
              p.x >= box.x - 6 &&
              p.x <= box.x + box.w + 6 &&
              p.y >= box.y - 6 &&
              p.y <= box.y + box.h + 6
            ) {
              p.vy = -p.vy;
              p.y = prevY < box.y ? box.y - 7 : box.y + box.h + 7;
              p.chainCount += 1;
              spawnFloat(p.x, box.y - 8, 'BANK +1', '#38A3A5');
            }
          }
        }

        // Enemy silhouette collisions + ricochet homing toward next target
        for (let ei = 0; ei < s.enemies.length; ei += 1) {
          const e = s.enemies[ei];
          if (!e || e.hp <= 0) continue;
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const hitDist = e.r + 7;
          if (dx * dx + dy * dy <= hitDist * hitDist) {
            p.chainCount += 1;
            const chainMult = 1 + (p.chainCount - 1) * (0.25 + s.mods.chainStepBonus);
            const ringBonus = s.bossPhase === 3 ? 1.5 : 1;
            const dmg = s.mods.baseDamage * chainMult * ringBonus;

            e.hp -= dmg;
            e.hitFlash = 0.25;
            if (e.hp <= 0) e.respawnTimer = 2.6;

            s.lastDamage = dmg;
            if (p.chainCount > s.bestChain) s.bestChain = p.chainCount;
            hudDirty = true;

            spawnFloat(e.x, e.y - 18, `${Math.round(dmg)} (${chainMult.toFixed(2)}x)`, '#F5A623');

            // Arc Split power-up
            if (s.mods.arcSplit && !p.hasSplit) {
              p.hasSplit = true;
              const curAng = Math.atan2(p.vy, p.vx);
              spawnProjectile(e.x, e.y, curAng + 0.48, 440, true, p.chainCount);
            }

            // Smart ricochet: find nearest alive enemy or boss to chain toward
            let nextTargetX = BOSS_X;
            let nextTargetY = BOSS_Y;
            let bestDistSq = Infinity;
            for (let oi = 0; oi < s.enemies.length; oi += 1) {
              const other = s.enemies[oi];
              if (!other || other.id === e.id || other.hp <= 0) continue;
              const odx = other.x - e.x;
              const ody = other.y - e.y;
              const dSq = odx * odx + ody * ody;
              if (dSq < bestDistSq) {
                bestDistSq = dSq;
                nextTargetX = other.x;
                nextTargetY = other.y;
              }
            }
            if (s.bossHp > 0 && bestDistSq > 220 * 220) {
              nextTargetX = BOSS_X;
              nextTargetY = BOSS_Y;
            }

            spawnArc(prevX, prevY, e.x, e.y);
            const speed = Math.hypot(p.vx, p.vy);
            const nextAng = Math.atan2(nextTargetY - e.y, nextTargetX - e.x);
            p.vx = Math.cos(nextAng) * speed;
            p.vy = Math.sin(nextAng) * speed;
            p.x = e.x + Math.cos(nextAng) * (hitDist + 3);
            p.y = e.y + Math.sin(nextAng) * (hitDist + 3);
            p.bouncesLeft -= 1;
            if (p.bouncesLeft < 0) p.active = false;
            break;
          }
        }

        if (!p.active || s.bossHp <= 0) continue;

        // Boss orbiting shields (2 nodes)
        if (!p.pierceShield) {
          for (let sh = 0; sh < 2; sh += 1) {
            const ang = s.bossShieldAngle + sh * Math.PI;
            const sx = BOSS_X + Math.cos(ang) * 44;
            const sy = BOSS_Y + Math.sin(ang) * 32;
            const dx = p.x - sx;
            const dy = p.y - sy;
            if (dx * dx + dy * dy <= 16 * 16) {
              const nx = dx / (Math.hypot(dx, dy) || 1);
              const ny = dy / (Math.hypot(dx, dy) || 1);
              const dot = p.vx * nx + p.vy * ny;
              p.vx -= 2 * dot * nx;
              p.vy -= 2 * dot * ny;
              p.x = sx + nx * 18;
              p.y = sy + ny * 18;
              p.bouncesLeft -= 1;
              spawnFloat(sx, sy - 12, 'SHIELD DEFLECT', '#38A3A5');
              if (p.bouncesLeft < 0) p.active = false;
              break;
            }
          }
        }

        if (!p.active) continue;

        // Boss core hit
        const bdx = p.x - BOSS_X;
        const bdy = p.y - BOSS_Y;
        if (bdx * bdx + bdy * bdy <= 32 * 32) {
          p.chainCount += 1;
          const chainMult = 1 + (p.chainCount - 1) * (0.25 + s.mods.chainStepBonus);
          const pierceBonus = s.mods.phasePiercer ? 1.35 : 1;
          const phase3Bonus = s.bossPhase === 3 ? 2.0 : 1;
          const dmg = s.mods.baseDamage * chainMult * pierceBonus * phase3Bonus;

          s.bossHp = Math.max(0, s.bossHp - dmg);
          s.bossHitFlash = 0.25;
          s.lastDamage = dmg;
          if (p.chainCount > s.bestChain) s.bestChain = p.chainCount;
          hudDirty = true;

          spawnArc(prevX, prevY, BOSS_X, BOSS_Y);
          spawnFloat(BOSS_X, BOSS_Y - 26, `-${Math.round(dmg)} BOSS`, '#C6F432');

          const nLen = Math.hypot(bdx, bdy) || 1;
          const nx = bdx / nLen;
          const ny = bdy / nLen;
          const dot = p.vx * nx + p.vy * ny;
          p.vx -= 2 * dot * nx;
          p.vy -= 2 * dot * ny;
          p.x = BOSS_X + nx * 36;
          p.y = BOSS_Y + ny * 36;
          p.bouncesLeft -= 1;
          if (p.bouncesLeft < 0) p.active = false;
        }
      }

      // Update floating numbers & arc flashes
      for (let i = 0; i < MAX_FLOATS; i += 1) {
        const fl = s.floats[i];
        if (!fl || !fl.active) continue;
        fl.y += fl.vy * dt;
        fl.life -= dt;
        if (fl.life <= 0) fl.active = false;
      }
      for (let i = 0; i < MAX_ARCS; i += 1) {
        const a = s.arcs[i];
        if (!a || !a.active) continue;
        a.life -= dt;
        if (a.life <= 0) a.active = false;
      }

      hudSyncAccum += dt;
      if (hudDirty && hudSyncAccum > 0.08) {
        hudSyncAccum = 0;
        syncHud();
      }

      // --- RENDER ---
      const dpr = getToyDpr(qualityTier);
      const targetW = Math.round(ARENA_W * dpr);
      const targetH = Math.round(ARENA_H * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      const isBlockout = xrayMode === 'Blockout';
      const isSystems = xrayMode === 'Systems';
      const isNumbers = xrayMode === 'Numbers';

      const bgCol = isBlockout ? '#1A1C22' : '#171C22';
      const priCol = isBlockout ? '#8A8F98' : '#F5A623';
      const secCol = isBlockout ? '#5E6470' : '#38A3A5';
      const inkCol = isBlockout ? '#D4D7DD' : '#F7F3E8';

      ctx.fillStyle = bgCol;
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // 1.0 m drafting grid
      drawDraftingGrid(ctx, ARENA_W, ARENA_H, 32, isBlockout ? '#2F333E' : '#222933');

      // Arena boundary rule
      ctx.strokeStyle = isSystems ? '#C6F432' : '#2A3340';
      ctx.lineWidth = 1;
      ctx.strokeRect(10.5, 10.5, ARENA_W - 21, ARENA_H - 21);

      // Phase 3 Overload Ring
      if (s.bossPhase === 3 && s.bossHp > 0) {
        const ringR = 54 + (calmMode ? 24 : s.overloadPulse * 92);
        ctx.save();
        ctx.strokeStyle = isBlockout ? '#8A8F98' : '#C6F432';
        ctx.setLineDash([6, 4]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(BOSS_X, BOSS_Y, ringR, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = '10px "Fragment Mono", monospace';
        ctx.fillStyle = '#C6F432';
        ctx.fillText('PHASE 3 OVERLOAD ZONE (2.0x DMG)', BOSS_X - 96, BOSS_Y + ringR + 12);
        ctx.restore();
      }

      // Phase 2+ Deflector Barriers
      if (deflectorsActive) {
        for (let d = 0; d < 2; d += 1) {
          const box = d === 0 ? defLeft : defRight;
          ctx.fillStyle = isBlockout ? '#3A3F4B' : '#26333D';
          ctx.fillRect(box.x, box.y, box.w, box.h);
          ctx.strokeStyle = isSystems ? '#C6F432' : secCol;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);

          if (isBlockout || isSystems) {
            ctx.font = '10px "Fragment Mono", monospace';
            ctx.fillStyle = isSystems ? '#C6F432' : '#8A8F98';
            ctx.fillText(`DEFLECTOR_0${d + 1}`, box.x + 4, box.y - 4);
          }
        }
      }

      // Aim trajectory & bounce preview (computed cleanly without allocations)
      const aimLen = 175;
      let ax = THROWER_X;
      let ay = THROWER_Y - 12;
      let avx = Math.cos(s.aimAngle);
      let avy = Math.sin(s.aimAngle);

      ctx.save();
      ctx.strokeStyle = isSystems ? '#C6F432' : priCol;
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = isSystems ? 1.5 : 1.25;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      let remaining = isSystems ? 420 : aimLen;
      let bouncePreviewCount = isSystems ? 2 : 1;
      while (remaining > 0 && bouncePreviewCount >= 0) {
        let tHit = remaining;
        let hitAxis: 'x' | 'y' | 'none' = 'none';
        if (avx < -0.001) {
          const tx = (14 - ax) / avx;
          if (tx > 0 && tx < tHit) {
            tHit = tx;
            hitAxis = 'x';
          }
        } else if (avx > 0.001) {
          const tx = (ARENA_W - 14 - ax) / avx;
          if (tx > 0 && tx < tHit) {
            tHit = tx;
            hitAxis = 'x';
          }
        }
        if (avy < -0.001) {
          const ty = (14 - ay) / avy;
          if (ty > 0 && ty < tHit) {
            tHit = ty;
            hitAxis = 'y';
          }
        }
        ax += avx * tHit;
        ay += avy * tHit;
        ctx.lineTo(ax, ay);
        remaining -= tHit;
        if (hitAxis === 'x') {
          avx = -avx;
          bouncePreviewCount -= 1;
        } else if (hitAxis === 'y') {
          avy = -avy;
          bouncePreviewCount -= 1;
        } else {
          break;
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();

      // Boss Core + Orbiting Shields
      if (s.bossHp > 0) {
        // Systems aggro / tether aura
        if (isSystems) {
          ctx.save();
          ctx.strokeStyle = '#C6F432';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(BOSS_X, BOSS_Y, 82, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        // Boss polygon silhouette (octagon) or gray-box rect in Blockout
        ctx.save();
        ctx.fillStyle = s.bossHitFlash > 0 && !calmMode ? inkCol : isBlockout ? '#3A3F4B' : '#252E38';
        ctx.strokeStyle = s.bossPhase === 3 ? '#C6F432' : priCol;
        ctx.lineWidth = 2;
        if (isBlockout) {
          ctx.fillRect(BOSS_X - 28, BOSS_Y - 22, 56, 44);
          ctx.strokeRect(BOSS_X - 28, BOSS_Y - 22, 56, 44);
        } else {
          ctx.beginPath();
          for (let k = 0; k < 8; k += 1) {
            const a = (k * Math.PI) / 4 + Math.PI / 8;
            const px = BOSS_X + Math.cos(a) * 28;
            const py = BOSS_Y + Math.sin(a) * 24;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.font = '10px "Fragment Mono", monospace';
        ctx.fillStyle = inkCol;
        ctx.textAlign = 'center';
        ctx.fillText(isBlockout ? 'BOSS_CORE' : `PHASE ${s.bossPhase}`, BOSS_X, BOSS_Y + 4);
        if (isNumbers) {
          ctx.fillStyle = '#C6F432';
          ctx.fillText(`HP ${Math.round(s.bossHp)}/${BOSS_MAX_HP}`, BOSS_X, BOSS_Y - 30);
        }
        ctx.restore();

        // Orbiting shield nodes
        for (let sh = 0; sh < 2; sh += 1) {
          const ang = s.bossShieldAngle + sh * Math.PI;
          const sx = BOSS_X + Math.cos(ang) * 44;
          const sy = BOSS_Y + Math.sin(ang) * 32;
          ctx.fillStyle = s.mods.phasePiercer ? '#2A2D36' : secCol;
          ctx.strokeStyle = s.mods.phasePiercer ? '#8A8F98' : inkCol;
          ctx.lineWidth = 1.5;
          ctx.fillRect(sx - 9, sy - 6, 18, 12);
          ctx.strokeRect(sx - 9, sy - 6, 18, 12);
        }
      } else {
        ctx.save();
        ctx.font = '13px "Fragment Mono", monospace';
        ctx.fillStyle = '#C6F432';
        ctx.textAlign = 'center';
        ctx.fillText('BOSS DEFEATED // PRESS RESET FOR NEXT RUN', BOSS_X, BOSS_Y);
        ctx.restore();
      }

      // Enemy silhouettes
      for (let i = 0; i < s.enemies.length; i += 1) {
        const e = s.enemies[i];
        if (!e || e.hp <= 0) continue;

        if (isSystems) {
          ctx.save();
          ctx.strokeStyle = 'rgba(198, 244, 50, 0.35)';
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.arc(e.x, e.y, e.aggroRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
          ctx.restore();
        }

        ctx.save();
        ctx.fillStyle = e.hitFlash > 0 && !calmMode ? inkCol : isBlockout ? '#333844' : '#222C36';
        ctx.strokeStyle = isBlockout ? '#8A8F98' : secCol;
        ctx.lineWidth = 1.75;
        if (isBlockout) {
          ctx.fillRect(e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
          ctx.strokeRect(e.x - e.r, e.y - e.r, e.r * 2, e.r * 2);
        } else {
          // Diamond silhouette
          ctx.beginPath();
          ctx.moveTo(e.x, e.y - e.r);
          ctx.lineTo(e.x + e.r, e.y);
          ctx.lineTo(e.x, e.y + e.r);
          ctx.lineTo(e.x - e.r, e.y);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }

        // Mini HP bar above enemy
        const ratio = clamp(e.hp / e.maxHp, 0, 1);
        ctx.fillStyle = '#0C0D10';
        ctx.fillRect(e.x - 14, e.y - e.r - 8, 28, 4);
        ctx.fillStyle = priCol;
        ctx.fillRect(e.x - 14, e.y - e.r - 8, 28 * ratio, 4);

        if (isBlockout || isNumbers) {
          ctx.font = '10px "Fragment Mono", monospace';
          ctx.fillStyle = isNumbers ? '#C6F432' : '#8A8F98';
          ctx.textAlign = 'center';
          ctx.fillText(isNumbers ? `${Math.round(e.hp)}HP` : `E_0${e.id}`, e.x, e.y + 4);
        }
        ctx.restore();
      }

      // Arc lightning segments (crisp angular zig-zag, no neon glow slop)
      for (let i = 0; i < MAX_ARCS; i += 1) {
        const a = s.arcs[i];
        if (!a || !a.active) continue;
        const mx = (a.x1 + a.x2) * 0.5 + ((i % 2 === 0 ? 1 : -1) * 10);
        const my = (a.y1 + a.y2) * 0.5 - 6;
        ctx.save();
        ctx.strokeStyle = isBlockout ? '#E9E7E1' : '#F5A623';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a.x1, a.y1);
        ctx.lineTo(mx, my);
        ctx.lineTo(a.x2, a.y2);
        ctx.stroke();
        ctx.restore();
      }

      // Active projectiles & trails
      for (let i = 0; i < MAX_PROJS; i += 1) {
        const p = s.projs[i];
        if (!p || !p.active) continue;

        if (p.trailLen > 1) {
          ctx.save();
          ctx.strokeStyle = isSystems ? '#C6F432' : priCol;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.trailX[0] ?? p.x, p.trailY[0] ?? p.y);
          for (let t = 1; t < p.trailLen; t += 1) {
            ctx.lineTo(p.trailX[t] ?? p.x, p.trailY[t] ?? p.y);
          }
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = inkCol;
        ctx.strokeStyle = priCol;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        if (isNumbers) {
          ctx.font = '10px "Fragment Mono", monospace';
          ctx.fillStyle = '#C6F432';
          ctx.fillText(`x${(1 + p.chainCount * (0.25 + s.mods.chainStepBonus)).toFixed(2)}`, p.x + 8, p.y - 6);
        }
      }

      // Player thrower pedestal
      ctx.save();
      ctx.fillStyle = isBlockout ? '#3A3F4B' : '#232B35';
      ctx.strokeStyle = priCol;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(THROWER_X, THROWER_Y, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Aim reticle indicator
      const rx = THROWER_X + Math.cos(s.aimAngle) * 24;
      const ry = THROWER_Y + Math.sin(s.aimAngle) * 24;
      ctx.strokeStyle = '#C6F432';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(THROWER_X, THROWER_Y);
      ctx.lineTo(rx, ry);
      ctx.stroke();
      ctx.restore();

      // Floating numbers
      for (let i = 0; i < MAX_FLOATS; i += 1) {
        const fl = s.floats[i];
        if (!fl || !fl.active) continue;
        ctx.save();
        ctx.globalAlpha = clamp(fl.life * 1.4, 0, 1);
        ctx.font = '11px "Fragment Mono", monospace';
        ctx.fillStyle = isBlockout ? '#E9E7E1' : fl.color;
        ctx.textAlign = 'center';
        ctx.fillText(fl.text, fl.x, fl.y);
        ctx.restore();
      }

      ctx.restore();
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [calmMode, fireThrow, qualityTier, syncHud, xrayMode]);

  const canvasCoordsFromEvent = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * ARENA_W;
    const y = ((e.clientY - rect.top) / rect.height) * ARENA_H;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = canvasCoordsFromEvent(e);
    const s = simRef.current;
    s.isDragging = true;
    s.dragStartX = x;
    s.dragStartY = y;
    s.dragCurX = x;
    s.dragCurY = y;
    s.aimAngle = clamp(Math.atan2(y - THROWER_Y, x - THROWER_X), -Math.PI + 0.16, -0.16);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { x, y } = canvasCoordsFromEvent(e);
    const s = simRef.current;
    if (s.isDragging) {
      s.dragCurX = x;
      s.dragCurY = y;
      const dx = x - s.dragStartX;
      const dy = y - s.dragStartY;
      // Slingshot flick if dragged far, otherwise direct aim toward pointer
      if (Math.hypot(dx, dy) > 24 && dy > 8) {
        s.aimAngle = clamp(Math.atan2(-dy, -dx), -Math.PI + 0.16, -0.16);
      } else {
        s.aimAngle = clamp(Math.atan2(y - THROWER_Y, x - THROWER_X), -Math.PI + 0.16, -0.16);
      }
    } else {
      s.aimAngle = clamp(Math.atan2(y - THROWER_Y, x - THROWER_X), -Math.PI + 0.16, -0.16);
    }
  };

  const handlePointerUp = () => {
    const s = simRef.current;
    if (!s.isDragging) return;
    s.isDragging = false;
    fireThrow(s.aimAngle);
  };

  const bossPct = Math.round((hud.bossHp / BOSS_MAX_HP) * 100);

  return (
    <div
      ref={containerRef}
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}
    >
      {/* Top Boss HP & Phase Telemetry Strip */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-3)',
          padding: 'var(--space-2) var(--space-3)',
          backgroundColor: 'var(--color-bg-ground)',
          border: '1px solid var(--color-border-hairline)',
        }}
      >
        <div style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: '#F5A623' }}>
              STORM BOSS // PHASE {hud.bossPhase} OF 3
            </span>
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
              {hud.bossHp} / {BOSS_MAX_HP} HP ({bossPct}%)
            </span>
          </div>
          <div
            role="progressbar"
            aria-label="Boss health"
            aria-valuenow={hud.bossHp}
            aria-valuemin={0}
            aria-valuemax={BOSS_MAX_HP}
            style={{
              height: 10,
              backgroundColor: 'var(--color-bg-elevated)',
              border: '1px solid var(--color-border-interactive)',
              position: 'relative',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                backgroundColor: hud.bossPhase === 3 ? 'var(--color-accent)' : '#F5A623',
                transformOrigin: 'left center',
                transform: `scaleX(${Math.max(0, Math.min(1, bossPct / 100))})`,
                transition: 'transform var(--dur-press) var(--ease-out-strong)',
              }}
            />
            {/* Phase 2 & Phase 3 threshold notches */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '33.3%',
                top: 0,
                bottom: 0,
                width: 2,
                backgroundColor: 'var(--color-bg-ground)',
              }}
            />
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '66.6%',
                top: 0,
                bottom: 0,
                width: 2,
                backgroundColor: 'var(--color-bg-ground)',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
          <span className="badge">BEST CHAIN: {hud.bestChain}x</span>
          <span className="badge">ROULETTE IN: {hud.throwsUntilRoulette}</span>
        </div>
      </div>

      {/* Main Interactive Arena Canvas */}
      <div style={{ position: 'relative' }}>
        <canvas
          ref={canvasRef}
          tabIndex={0}
          role="application"
          aria-label="Thunder Warrior ricochet throwing arena. Click, drag, or press Space to throw an arc disc."
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          style={{
            width: '100%',
            height: 'auto',
            aspectRatio: `${ARENA_W} / ${ARENA_H}`,
            display: 'block',
            border: '1px solid var(--color-border-interactive)',
            cursor: 'crosshair',
            touchAction: 'none',
          }}
        />

        {/* Power-Up Roulette Overlay */}
        {rouletteCards && (
          <div
            role="region"
            aria-label="Illustrative power-up roulette"
            style={{
              marginTop: 'var(--space-3)',
              padding: 'var(--space-4)',
              backgroundColor: 'var(--color-bg-surface)',
              border: '1px solid var(--color-accent)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 'var(--space-3)',
                gap: 'var(--space-2)',
              }}
            >
              <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
                POWER-UP ROULETTE — CHOOSE 1 OF 3
              </span>
              <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-text-muted)' }}>
                Keys Q / W / E
              </span>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
                gap: 'var(--space-2)',
              }}
            >
              {rouletteCards.map((card, idx) => (
                <button
                  key={card.id}
                  type="button"
                  className={`btn ${selectedCardIdx === idx ? 'btn-primary' : ''}`}
                  onClick={() => applyCard(card)}
                  style={{
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    padding: 'var(--space-3)',
                    height: 'auto',
                    textAlign: 'left',
                    gap: 4,
                  }}
                >
                  <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', opacity: 0.8 }}>
                    [{idx === 0 ? 'Q' : idx === 1 ? 'W' : 'E'}] {card.tag}
                  </span>
                  <strong style={{ fontSize: 'var(--text-ui-sm)' }}>{card.title}</strong>
                  <span style={{ fontSize: 'var(--text-mono-xs)', opacity: 0.85, lineHeight: 1.35 }}>
                    {card.detail}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Controls & Numbers Telemetry Footer */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 'var(--space-2)',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => fireThrow(simRef.current.aimAngle)}
          >
            Throw Disc (Space)
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => dealRoulette()}
          >
            Deal Roulette
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={resetRun}
          >
            Reset Arena (R)
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
          {hud.activeUpgrades.length > 0 && (
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: '#F5A623' }}>
              ACTIVE: {hud.activeUpgrades.join(' · ')}
            </span>
          )}
          {xrayMode === 'Numbers' && (
            <span className="mono" style={{ fontSize: 'var(--text-mono-xs)', color: 'var(--color-accent)' }}>
              LAST HIT: {hud.lastDamage} DMG · THROWS: {hud.totalThrows}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
