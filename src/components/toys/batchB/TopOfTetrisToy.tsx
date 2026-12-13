'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { InteractiveToyProps } from '@/components/toys/registry';
import {
  createGamepadReader,
  getXrayPalette,
  syncCanvasResolution,
  useDocumentHidden,
  usePrefersReducedMotion,
} from './toyUtils';

const COLS = 14;
const ROWS = 9;
const TILE = 40;
const LOGICAL_W = COLS * TILE; // 560
const LOGICAL_H = ROWS * TILE; // 360

type CellKind = 0 | 1 | 2 | 3; // 0=air, 1=cavern rock, 2=cyan tetromino, 3=ochre tetromino

interface PieceShape {
  id: 'I' | 'L' | 'O' | 'T' | 'J';
  colorKind: 2 | 3;
  cells: Array<[number, number]>; // [dx, dy] relative to pivot
}

const PIECE_QUEUE: PieceShape[] = [
  { id: 'I', colorKind: 2, cells: [[-1, 0], [0, 0], [1, 0], [2, 0]] },
  { id: 'O', colorKind: 3, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  { id: 'L', colorKind: 3, cells: [[-1, 1], [-1, 0], [0, 0], [1, 0]] },
  { id: 'T', colorKind: 2, cells: [[-1, 0], [0, 0], [1, 0], [0, 1]] },
  { id: 'J', colorKind: 3, cells: [[-1, 0], [0, 0], [1, 0], [1, 1]] },
];

function buildInitialGrid(): CellKind[][] {
  const g: CellKind[][] = Array.from({ length: ROWS }, () =>
    Array.from({ length: COLS }, () => 0 as CellKind)
  );
  // Left ledge (cols 0..3, top at row 6)
  for (let c = 0; c <= 3; c += 1) {
    for (let r = 6; r < ROWS; r += 1) {
      g[r]![c] = 1;
    }
  }
  // Chasm bedrock (row 8) + two stalagmite anchor pillars at (5,7) and (8,7)
  for (let c = 4; c <= 9; c += 1) {
    g[8]![c] = 1;
  }
  g[7]![5] = 1;
  g[7]![8] = 1;

  // Right exit ledge (cols 10..13, top at row 5)
  for (let c = 10; c < COLS; c += 1) {
    for (let r = 5; r < ROWS; r += 1) {
      g[r]![c] = 1;
    }
  }
  return g;
}

function cloneGrid(grid: CellKind[][]): CellKind[][] {
  return grid.map((row) => [...row]);
}

function rotateCellsCW(cells: Array<[number, number]>): Array<[number, number]> {
  return cells.map(([x, y]) => [-y, x]);
}

function canPlace(
  grid: CellKind[][],
  cells: Array<[number, number]>,
  cx: number,
  cy: number
): boolean {
  for (const [dx, dy] of cells) {
    const x = cx + dx;
    const y = cy + dy;
    if (x < 0 || x >= COLS || y >= ROWS) return false;
    if (y >= 0 && grid[y]?.[x] !== 0) return false;
  }
  return true;
}

function computeDropRow(
  grid: CellKind[][],
  cells: Array<[number, number]>,
  cx: number,
  startY: number
): number {
  let y = startY;
  while (canPlace(grid, cells, cx, y + 1)) {
    y += 1;
  }
  return y;
}

interface PathWaypoint {
  col: number;
  standRow: number; // row where spelunker's feet rest (top surface row - 1? No: top solid row index)
  isJump: boolean;
}

function findSurfaceRow(grid: CellKind[][], col: number): number | null {
  for (let r = 0; r < ROWS; r += 1) {
    if ((grid[r]?.[col] ?? 0) !== 0) {
      return r;
    }
  }
  return null;
}

/**
 * Computes spelunker traversal path from col 1 towards col 12.
 * Can step/climb up to 1 row, drop up to 1 row (never into pit row >= 7),
 * and leap across a 1-column gap as long as headroom is clear.
 */
function solveSpelunkerPath(grid: CellKind[][]): {
  waypoints: PathWaypoint[];
  reachedGoal: boolean;
  coveredGapCols: number;
} {
  const surfaces: Array<number | null> = [];
  for (let c = 0; c < COLS; c += 1) {
    surfaces.push(findSurfaceRow(grid, c));
  }

  let coveredGapCols = 0;
  for (let c = 4; c <= 9; c += 1) {
    const s = surfaces[c];
    if (typeof s === 'number' && s <= 6) {
      coveredGapCols += 1;
    }
  }

  const startSurface = surfaces[1] ?? 6;
  const waypoints: PathWaypoint[] = [{ col: 1, standRow: startSurface, isJump: false }];
  let curCol = 1;
  let curSurface = startSurface;
  const visited = new Set<number>([1]);

  for (let step = 0; step < 24; step += 1) {
    if (curCol >= 12) {
      return { waypoints, reachedGoal: true, coveredGapCols };
    }

    // Try direct step to curCol + 1
    const nextCol = curCol + 1;
    const nextSurf = surfaces[nextCol] ?? null;
    const headroomClear =
      nextSurf !== null &&
      nextSurf >= 2 &&
      (grid[nextSurf - 1]?.[nextCol] ?? 0) === 0;

    if (
      nextSurf !== null &&
      nextSurf <= 6 &&
      headroomClear &&
      curSurface - nextSurf <= 1 &&
      nextSurf - curSurface <= 1 &&
      !visited.has(nextCol)
    ) {
      curCol = nextCol;
      curSurface = nextSurf;
      visited.add(curCol);
      waypoints.push({
        col: curCol,
        standRow: curSurface,
        isJump: curSurface < (waypoints[waypoints.length - 1]?.standRow ?? curSurface),
      });
      continue;
    }

    // Try 1-column gap jump to curCol + 2
    const jumpCol = curCol + 2;
    const jumpSurf = jumpCol < COLS ? (surfaces[jumpCol] ?? null) : null;
    const jumpHeadroom =
      jumpSurf !== null &&
      jumpSurf >= 2 &&
      (grid[jumpSurf - 1]?.[jumpCol] ?? 0) === 0 &&
      (grid[Math.min(curSurface, jumpSurf) - 1]?.[curCol + 1] ?? 0) === 0;

    if (
      jumpSurf !== null &&
      jumpSurf <= 6 &&
      jumpHeadroom &&
      curSurface - jumpSurf <= 1 &&
      jumpSurf - curSurface <= 1 &&
      !visited.has(jumpCol)
    ) {
      curCol = jumpCol;
      curSurface = jumpSurf;
      visited.add(curCol);
      waypoints.push({ col: curCol, standRow: curSurface, isJump: true });
      continue;
    }

    break;
  }

  return {
    waypoints,
    reachedGoal: curCol >= 12,
    coveredGapCols,
  };
}

export function TopOfTetrisToy({
  project,
  xrayMode,
  qualityTier,
  calmMode,
  onInteract,
}: InteractiveToyProps) {
  const [grid, setGrid] = useState<CellKind[][]>(() => buildInitialGrid());
  const [history, setHistory] = useState<CellKind[][][]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [activePiece, setActivePiece] = useState<{
    cx: number;
    cy: number;
    cells: Array<[number, number]>;
    colorKind: 2 | 3;
    id: PieceShape['id'];
  }>(() => ({
    cx: 5,
    cy: 1,
    cells: PIECE_QUEUE[0]!.cells,
    colorKind: PIECE_QUEUE[0]!.colorKind,
    id: PIECE_QUEUE[0]!.id,
  }));
  const [piecesDropped, setPiecesDropped] = useState(0);
  const [runnerProgress, setRunnerProgress] = useState(0); // index/progress along waypoints
  const [isRunning, setIsRunning] = useState(false);
  const [statusMessage, setStatusMessage] = useState(
    'Rotate (R) and Drop (Space / Click) tetrominoes across the 6-column chasm.'
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const isDocHidden = useDocumentHidden();
  const isCalm = calmMode || reducedMotion;

  const pathInfo = useMemo(() => solveSpelunkerPath(grid), [grid]);

  const stateRef = useRef({
    grid,
    activePiece,
    xrayMode,
    pathInfo,
    runnerProgress,
    isRunning,
  });
  stateRef.current = {
    grid,
    activePiece,
    xrayMode,
    pathInfo,
    runnerProgress,
    isRunning,
  };

  const spawnNextPiece = useCallback((nextIdx: number, targetGrid: CellKind[][]) => {
    const tpl = PIECE_QUEUE[nextIdx % PIECE_QUEUE.length]!;
    let spawnX = 6;
    if (!canPlace(targetGrid, tpl.cells, spawnX, 1)) {
      // Shift if center shaft is tall
      for (let candidate = 4; candidate <= 9; candidate += 1) {
        if (canPlace(targetGrid, tpl.cells, candidate, 1)) {
          spawnX = candidate;
          break;
        }
      }
    }
    setQueueIndex(nextIdx);
    setActivePiece({
      cx: spawnX,
      cy: 1,
      cells: tpl.cells,
      colorKind: tpl.colorKind,
      id: tpl.id,
    });
  }, []);

  const shiftPiece = useCallback(
    (dx: number) => {
      onInteract();
      setActivePiece((prev) => {
        if (canPlace(stateRef.current.grid, prev.cells, prev.cx + dx, prev.cy)) {
          return { ...prev, cx: prev.cx + dx };
        }
        return prev;
      });
    },
    [onInteract]
  );

  const rotatePiece = useCallback(() => {
    onInteract();
    setActivePiece((prev) => {
      if (prev.id === 'O') return prev;
      const rotated = rotateCellsCW(prev.cells);
      const kicks = [0, -1, 1, -2, 2];
      for (const kick of kicks) {
        if (canPlace(stateRef.current.grid, rotated, prev.cx + kick, prev.cy)) {
          return { ...prev, cx: prev.cx + kick, cells: rotated };
        }
      }
      return prev;
    });
  }, [onInteract]);

  const dropPiece = useCallback(() => {
    onInteract();
    const currentGrid = stateRef.current.grid;
    const piece = stateRef.current.activePiece;
    const landY = computeDropRow(currentGrid, piece.cells, piece.cx, piece.cy);
    if (!canPlace(currentGrid, piece.cells, piece.cx, landY)) return;

    const nextGrid = cloneGrid(currentGrid);
    for (const [dx, dy] of piece.cells) {
      const gx = piece.cx + dx;
      const gy = landY + dy;
      if (gy >= 0 && gy < ROWS && gx >= 0 && gx < COLS) {
        nextGrid[gy]![gx] = piece.colorKind;
      }
    }

    setHistory((prev) => [...prev.slice(-11), currentGrid]);
    setGrid(nextGrid);
    setPiecesDropped((c) => c + 1);
    spawnNextPiece(queueIndex + 1, nextGrid);

    const solved = solveSpelunkerPath(nextGrid);
    if (solved.reachedGoal) {
      setIsRunning(true);
      setRunnerProgress(0);
      setStatusMessage('Bridge complete! Spelunker dashing to exit flag.');
    } else {
      setStatusMessage(
        `Placed ${piece.id}-piece (${solved.coveredGapCols}/6 chasm cols bridged).`
      );
    }
  }, [onInteract, queueIndex, spawnNextPiece]);

  const triggerTestRun = useCallback(() => {
    onInteract();
    setRunnerProgress(0);
    setIsRunning(true);
    setStatusMessage(
      pathInfo.reachedGoal
        ? 'Spelunker crossing bridged cavern to exit!'
        : `Spelunker scouting bridge (${pathInfo.coveredGapCols}/6 chasm cols bridged)...`
    );
  }, [onInteract, pathInfo.coveredGapCols, pathInfo.reachedGoal]);

  const undoLastPiece = useCallback(() => {
    onInteract();
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1]!;
      setGrid(last);
      setPiecesDropped((c) => Math.max(0, c - 1));
      setIsRunning(false);
      setRunnerProgress(0);
      setStatusMessage('Undid last tetromino placement.');
      return prev.slice(0, -1);
    });
  }, [onInteract]);

  const resetCave = useCallback(() => {
    onInteract();
    const fresh = buildInitialGrid();
    setGrid(fresh);
    setHistory([]);
    setPiecesDropped(0);
    setIsRunning(false);
    setRunnerProgress(0);
    spawnNextPiece(0, fresh);
    setStatusMessage('Cavern reset. Rotate (R) and drop pieces to bridge the gap.');
  }, [onInteract, spawnNextPiece]);

  // Keyboard controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (e.key === 'ArrowLeft' || key === 'a') {
        e.preventDefault();
        shiftPiece(-1);
      } else if (e.key === 'ArrowRight' || key === 'd') {
        e.preventDefault();
        shiftPiece(1);
      } else if (e.key === 'ArrowUp' || key === 'w' || key === 'r') {
        e.preventDefault();
        rotatePiece();
      } else if (e.key === 'ArrowDown' || key === 's') {
        e.preventDefault();
        dropPiece();
      } else if (key === 'u') {
        e.preventDefault();
        undoLastPiece();
      } else if (
        (e.key === ' ' || e.key === 'Enter') &&
        target?.tagName !== 'BUTTON' &&
        target?.tagName !== 'A' &&
        document.activeElement?.closest('[data-toy="top-of-tetris"]')
      ) {
        e.preventDefault();
        dropPiece();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [dropPiece, rotatePiece, shiftPiece, undoLastPiece]);

  // Canvas pointer click: align column or drop if already aligned
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.currentTarget.focus({ preventScroll: true });
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * COLS;
    const targetCol = Math.max(1, Math.min(COLS - 2, Math.floor(nx)));

    if (targetCol === activePiece.cx) {
      dropPiece();
    } else {
      onInteract();
      setActivePiece((prev) => {
        if (canPlace(grid, prev.cells, targetCol, prev.cy)) {
          return { ...prev, cx: targetCol };
        }
        // Step one column toward click
        const step = Math.sign(targetCol - prev.cx);
        if (step !== 0 && canPlace(grid, prev.cells, prev.cx + step, prev.cy)) {
          return { ...prev, cx: prev.cx + step };
        }
        return prev;
      });
    }
  };

  // Main render + spelunker animation + gamepad loop
  useEffect(() => {
    if (isDocHidden) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const readGamepad = createGamepadReader();
    let rafId = 0;
    let lastNow = performance.now();
    let stickCooldown = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      // Gamepad polling
      stickCooldown = Math.max(0, stickCooldown - dt);
      const gp = readGamepad();
      if (gp.connected) {
        if (gp.westJustPressed || gp.dpadUpJustPressed) rotatePiece();
        if (gp.southJustPressed) dropPiece();
        if (gp.eastJustPressed) triggerTestRun();
        if (gp.northJustPressed) resetCave();
        if (stickCooldown <= 0) {
          if (gp.axisX < -0.4 || gp.dpadLeftJustPressed) {
            shiftPiece(-1);
            stickCooldown = 0.16;
          } else if (gp.axisX > 0.4 || gp.dpadRightJustPressed) {
            shiftPiece(1);
            stickCooldown = 0.16;
          }
        }
      }

      // Advance autonomous spelunker run
      const st = stateRef.current;
      if (st.isRunning) {
        const maxIdx = Math.max(0, st.pathInfo.waypoints.length - 1);
        if (isCalm) {
          setRunnerProgress(maxIdx);
          setIsRunning(false);
        } else {
          setRunnerProgress((prev) => {
            const next = prev + dt * 4.2;
            if (next >= maxIdx) {
              setIsRunning(false);
              return maxIdx;
            }
            return next;
          });
        }
      }

      const ctx = syncCanvasResolution(canvas, LOGICAL_W, LOGICAL_H, qualityTier);
      if (ctx) {
        const pal = getXrayPalette(project.slug, st.xrayMode);
        const mode = st.xrayMode;

        // Cavern backdrop
        ctx.fillStyle = pal.surface;
        ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);

        // Chasm depth accent in rows 6..8, cols 4..9
        ctx.fillStyle = mode === 'Blockout' ? '#16181E' : '#0E121A';
        ctx.fillRect(4 * TILE, 5 * TILE, 6 * TILE, 4 * TILE);

        // Grid hairlines
        ctx.strokeStyle = pal.wire;
        ctx.lineWidth = 1;
        for (let c = 0; c <= COLS; c += 1) {
          ctx.beginPath();
          ctx.moveTo(c * TILE, 0);
          ctx.lineTo(c * TILE, LOGICAL_H);
          ctx.stroke();
        }
        for (let r = 0; r <= ROWS; r += 1) {
          ctx.beginPath();
          ctx.moveTo(0, r * TILE);
          ctx.lineTo(LOGICAL_W, r * TILE);
          ctx.stroke();
        }

        // Draw locked cavern + tetromino tiles
        for (let r = 0; r < ROWS; r += 1) {
          for (let c = 0; c < COLS; c += 1) {
            const cell = st.grid[r]?.[c] ?? 0;
            if (cell === 0) continue;

            const x = c * TILE;
            const y = r * TILE;

            if (cell === 1) {
              ctx.fillStyle = mode === 'Blockout' ? '#2A2D36' : '#212A36';
              ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
              ctx.strokeStyle = pal.wire;
              ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
            } else {
              const fill =
                mode === 'Blockout'
                  ? '#8A8F98'
                  : cell === 2
                    ? pal.primary
                    : pal.secondary;
              ctx.fillStyle = fill;
              ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
              // Inner tile bevel line
              ctx.strokeStyle = pal.ink;
              ctx.lineWidth = 1;
              ctx.strokeRect(x + 5, y + 5, TILE - 10, TILE - 10);
            }

            if (mode === 'Systems') {
              ctx.fillStyle = pal.debug;
              ctx.font = '9px "Fragment Mono", monospace';
              ctx.fillText('1', x + 5, y + 13);
            }
          }
        }

        // Ghost landing preview
        const ghostY = computeDropRow(
          st.grid,
          st.activePiece.cells,
          st.activePiece.cx,
          st.activePiece.cy
        );
        ctx.strokeStyle = pal.debug;
        ctx.setLineDash([4, 3]);
        ctx.lineWidth = 1.5;
        for (const [dx, dy] of st.activePiece.cells) {
          const gx = (st.activePiece.cx + dx) * TILE;
          const gy = (ghostY + dy) * TILE;
          if (gy >= 0) {
            ctx.strokeRect(gx + 3, gy + 3, TILE - 6, TILE - 6);
          }
        }
        ctx.setLineDash([]);

        // Active hovering tetromino at top shaft
        const activeColor =
          mode === 'Blockout'
            ? '#B4B9C2'
            : st.activePiece.colorKind === 2
              ? pal.primary
              : pal.secondary;
        ctx.fillStyle = activeColor;
        for (const [dx, dy] of st.activePiece.cells) {
          const ax = (st.activePiece.cx + dx) * TILE;
          const ay = (st.activePiece.cy + dy) * TILE;
          if (ay >= 0) {
            ctx.fillRect(ax + 2, ay + 2, TILE - 4, TILE - 4);
            ctx.strokeStyle = pal.ink;
            ctx.lineWidth = 1.5;
            ctx.strokeRect(ax + 2, ay + 2, TILE - 4, TILE - 4);
          }
        }

        // Exit Flag at (col 12, row 5)
        const flagBaseX = 12 * TILE + TILE * 0.5;
        const flagBaseY = 5 * TILE;
        ctx.strokeStyle = pal.ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(flagBaseX, flagBaseY);
        ctx.lineTo(flagBaseX, flagBaseY - 34);
        ctx.stroke();
        ctx.fillStyle = st.pathInfo.reachedGoal ? pal.debug : pal.secondary;
        ctx.beginPath();
        ctx.moveTo(flagBaseX, flagBaseY - 34);
        ctx.lineTo(flagBaseX + 20, flagBaseY - 26);
        ctx.lineTo(flagBaseX, flagBaseY - 18);
        ctx.closePath();
        ctx.fill();

        // Systems X-ray: BFS walkable path & parabolic jump arc
        if (mode === 'Systems' || mode === 'Numbers') {
          const wps = st.pathInfo.waypoints;
          ctx.strokeStyle = pal.debug;
          ctx.lineWidth = 2;
          ctx.beginPath();
          for (let i = 0; i < wps.length; i += 1) {
            const wp = wps[i]!;
            const px = wp.col * TILE + TILE * 0.5;
            const py = wp.standRow * TILE - 8;
            if (i === 0) {
              ctx.moveTo(px, py);
            } else {
              const prev = wps[i - 1]!;
              const prevX = prev.col * TILE + TILE * 0.5;
              const prevY = prev.standRow * TILE - 8;
              if (wp.isJump) {
                ctx.quadraticCurveTo((prevX + px) * 0.5, Math.min(prevY, py) - 26, px, py);
              } else {
                ctx.lineTo(px, py);
              }
            }
          }
          ctx.stroke();

          if (mode === 'Numbers') {
            ctx.fillStyle = pal.debug;
            ctx.font = '10px "Fragment Mono", monospace';
            for (let c = 4; c <= 9; c += 1) {
              const surf = findSurfaceRow(st.grid, c);
              ctx.fillText(
                surf !== null && surf <= 6 ? `R${surf}` : 'GAP',
                c * TILE + 8,
                ROWS * TILE - 8
              );
            }
          }
        }

        // Tiny Spelunker Avatar along waypoints
        const wps = st.pathInfo.waypoints;
        const clampedProg = Math.min(Math.max(0, st.runnerProgress), Math.max(0, wps.length - 1));
        const idx0 = Math.floor(clampedProg);
        const idx1 = Math.min(wps.length - 1, idx0 + 1);
        const frac = clampedProg - idx0;
        const wp0 = wps[idx0] ?? { col: 1, standRow: 6, isJump: false };
        const wp1 = wps[idx1] ?? wp0;

        const spCol = wp0.col + (wp1.col - wp0.col) * frac;
        const baseY0 = wp0.standRow * TILE;
        const baseY1 = wp1.standRow * TILE;
        const jumpLift = wp1.isJump && frac > 0 && frac < 1 ? Math.sin(frac * Math.PI) * 24 : 0;
        const spX = spCol * TILE + TILE * 0.5;
        const spY = baseY0 + (baseY1 - baseY0) * frac - jumpLift;

        // Spelunker body
        ctx.fillStyle = mode === 'Blockout' ? '#D2D4D9' : pal.ink;
        ctx.fillRect(spX - 7, spY - 22, 14, 16);
        // Legs
        ctx.strokeStyle = mode === 'Blockout' ? '#D2D4D9' : pal.ink;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(spX - 4, spY - 6);
        ctx.lineTo(spX - 4, spY);
        ctx.moveTo(spX + 4, spY - 6);
        ctx.lineTo(spX + 4, spY);
        ctx.stroke();
        // Miner helmet / visor
        ctx.fillStyle = st.pathInfo.reachedGoal ? pal.debug : pal.primary;
        ctx.fillRect(spX - 8, spY - 27, 16, 6);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [dropPiece, isCalm, isDocHidden, project.slug, qualityTier, resetCave, rotatePiece, shiftPiece, triggerTestRun]);

  return (
    <div
      data-toy="top-of-tetris"
      style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}
    >
      {/* Top Telemetry Strip */}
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
          <span className="badge">NEXT PIECE: {activePiece.id}</span>
          <span className={`badge ${pathInfo.reachedGoal ? 'badge-accent' : ''}`}>
            {pathInfo.reachedGoal ? 'PATH: EXIT REACHABLE' : 'PATH: BRIDGING CHASM'}
          </span>
        </div>

        <span className="mono" style={{ fontSize: 'var(--text-mono-xs)' }}>
          {xrayMode === 'Numbers'
            ? `PIECES: ${piecesDropped} · GAP COVERED: ${pathInfo.coveredGapCols}/6 (${Math.round((pathInfo.coveredGapCols / 6) * 100)}%)`
            : `PIECES DROPPED: ${piecesDropped} · GAP: ${pathInfo.coveredGapCols}/6`}
        </span>
      </div>

      {/* Cavern Physics Grid Canvas */}
      <div
        style={{
          border: '1px solid var(--color-border-interactive)',
          backgroundColor: '#151B24',
        }}
      >
        <canvas
          ref={canvasRef}
          width={LOGICAL_W}
          height={LOGICAL_H}
          tabIndex={0}
          onClick={handleCanvasClick}
          onContextMenu={(e) => {
            e.preventDefault();
            rotatePiece();
          }}
          aria-label="Top of Tetris falling-tetromino cave bridge canvas. Click column to aim, click active column to drop."
          style={{
            width: '100%',
            height: 'auto',
            display: 'block',
            aspectRatio: '560 / 360',
            cursor: 'pointer',
          }}
        />
      </div>

      {/* Accessible Controls (Mouse / Touch / Keyboard / Gamepad) */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
        <button type="button" className="btn btn-sm" onClick={() => shiftPiece(-1)} aria-label="Move tetromino left">
          ◀ Left
        </button>
        <button type="button" className="btn btn-sm" onClick={() => shiftPiece(1)} aria-label="Move tetromino right">
          Right ▶
        </button>
        <button type="button" className="btn btn-sm" onClick={rotatePiece}>
          Rotate (R)
        </button>
        <button type="button" className="btn btn-primary btn-sm" onClick={dropPiece}>
          Drop Piece (Space)
        </button>
        <button type="button" className="btn btn-sm" onClick={triggerTestRun}>
          Run Spelunker
        </button>
        <button type="button" className="btn btn-sm" onClick={undoLastPiece} disabled={history.length === 0}>
          Undo (U)
        </button>
        <button type="button" className="btn btn-sm" onClick={resetCave}>
          Reset Cave
        </button>
      </div>

      <p
        role="status"
        aria-live="polite"
        className="mono"
        style={{ fontSize: 'var(--text-mono-xs)', margin: 0, opacity: 0.92 }}
      >
        {statusMessage}
      </p>
    </div>
  );
}
