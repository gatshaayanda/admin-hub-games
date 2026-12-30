export type NavigationDirection = { x: number; z: number };

/**
 * Pick a locally traversable direction when an animal's direct movement is
 * blocked. This is a lightweight steering fallback, not a teleport or a
 * replacement for world collision. The caller supplies the same clearance
 * test used by the actor's movement controller.
 */
export function chooseWildlifeDetour(
  originX: number,
  originZ: number,
  desiredX: number,
  desiredZ: number,
  canOccupy: (x: number, z: number) => boolean,
  probeDistance = 1.8,
): NavigationDirection | null {
  const desiredLength = Math.hypot(desiredX, desiredZ);
  if (desiredLength < 0.0001) return null;

  const baseAngle = Math.atan2(desiredZ, desiredX);
  const offsets = [0, 0.38, -0.38, 0.78, -0.78, 1.18, -1.18, 1.58, -1.58, 2.05, -2.05, Math.PI];
  const steps = Math.max(2, Math.ceil(probeDistance / 0.22));
  let best: NavigationDirection | null = null;
  let bestScore = -Infinity;

  for (let index = 0; index < offsets.length; index += 1) {
    const angle = baseAngle + offsets[index];
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    let clear = true;
    for (let step = 1; step <= steps; step += 1) {
      const distance = (probeDistance * step) / steps;
      if (!canOccupy(originX + x * distance, originZ + z * distance)) {
        clear = false;
        break;
      }
    }
    if (!clear) continue;

    // Prefer progress toward the intended destination; the tiny index bias
    // makes equal left/right choices deterministic rather than jittery.
    const alignment = (x * desiredX + z * desiredZ) / desiredLength;
    const score = alignment - index * 0.0001;
    if (score > bestScore) {
      bestScore = score;
      best = { x, z };
    }
  }

  return best;
}

export type NavigationPoint = { x: number; z: number };

/** Collision-aware A* ground route for wildlife travelling around terrain. */
export function findWildlifePath(
  startX: number, startZ: number, targetX: number, targetZ: number,
  canOccupy: (x: number, z: number) => boolean,
  cellSize = 2.2, maxVisited = 6500,
): NavigationPoint[] | null {
  const toCell = (value: number) => Math.round(value / cellSize);
  const start = { x: toCell(startX), z: toCell(startZ) };
  const goal = { x: toCell(targetX), z: toCell(targetZ) };
  const key = (x: number, z: number) => `${x}:${z}`;
  const point = (cell: { x: number; z: number }) => ({ x: cell.x * cellSize, z: cell.z * cellSize });
  const walkable = (x: number, z: number) => canOccupy(x * cellSize, z * cellSize);
  if (Math.hypot(startX - targetX, startZ - targetZ) < cellSize * 1.4) return [{ x: targetX, z: targetZ }];
  let goalCell = goal;
  if (!walkable(goal.x, goal.z)) {
    let nearest: { x: number; z: number } | null = null;
    for (let radius = 1; radius <= 3 && !nearest; radius++) {
      for (let dx = -radius; dx <= radius && !nearest; dx++) for (let dz = -radius; dz <= radius; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) === radius && walkable(goal.x + dx, goal.z + dz)) {
          nearest = { x: goal.x + dx, z: goal.z + dz }; break;
        }
      }
    }
    if (!nearest) return null;
    goalCell = nearest;
  }
  if (!walkable(start.x, start.z)) {
    let nearest: { x: number; z: number } | null = null;
    for (let radius = 1; radius <= 3 && !nearest; radius++) {
      for (let dx = -radius; dx <= radius && !nearest; dx++) for (let dz = -radius; dz <= radius; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) === radius && walkable(start.x + dx, start.z + dz)) {
          nearest = { x: start.x + dx, z: start.z + dz }; break;
        }
      }
    }
    if (!nearest) return null;
    start.x = nearest.x; start.z = nearest.z;
  }
  const margin = Math.ceil(48 / cellSize);
  const minX = Math.min(start.x, goalCell.x) - margin, maxX = Math.max(start.x, goalCell.x) + margin;
  const minZ = Math.min(start.z, goalCell.z) - margin, maxZ = Math.max(start.z, goalCell.z) + margin;
  const heuristic = (x: number, z: number) => {
    const dx = Math.abs(goalCell.x - x), dz = Math.abs(goalCell.z - z);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };
  type Node = { x: number; z: number; g: number; f: number };
  const open: Node[] = [];
  const push = (node: Node) => {
    open.push(node); let i = open.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (open[p].f <= node.f) break; open[i] = open[p]; i = p; }
    open[i] = node;
  };
  const pop = (): Node | undefined => {
    const first = open[0], last = open.pop();
    if (open.length && last) {
      let i = 0;
      while (true) {
        const l = i * 2 + 1, r = l + 1; if (l >= open.length) break;
        const c = r < open.length && open[r].f < open[l].f ? r : l;
        if (open[c].f >= last.f) break; open[i] = open[c]; i = c;
      }
      open[i] = last;
    }
    return first;
  };
  const startKey = key(start.x, start.z), goalKey = key(goalCell.x, goalCell.z);
  const costs = new Map<string, number>([[startKey, 0]]);
  const parents = new Map<string, string>();
  push({ ...start, g: 0, f: heuristic(start.x, start.z) });
  const dirs = [[-1,0,1],[1,0,1],[0,-1,1],[0,1,1],[-1,-1,Math.SQRT2],[-1,1,Math.SQRT2],[1,-1,Math.SQRT2],[1,1,Math.SQRT2]] as const;
  let visited = 0, found = false;
  while (open.length && visited < maxVisited) {
    const current = pop()!, currentKey = key(current.x, current.z);
    if (current.g !== costs.get(currentKey)) continue;
    visited++;
    if (currentKey === goalKey) { found = true; break; }
    for (const [dx,dz,stepCost] of dirs) {
      const x = current.x + dx, z = current.z + dz;
      if (x < minX || x > maxX || z < minZ || z > maxZ || !walkable(x,z)) continue;
      if (dx && dz && (!walkable(current.x + dx,current.z) || !walkable(current.x,current.z + dz))) continue;
      const nextKey = key(x,z), g = current.g + stepCost;
      if (g >= (costs.get(nextKey) ?? Infinity)) continue;
      costs.set(nextKey,g); parents.set(nextKey,currentKey);
      push({x,z,g,f:g+heuristic(x,z)});
    }
  }
  if (!found) return null;
  const cells: Array<{x:number;z:number}> = [];
  let cursor = goalKey;
  while (cursor !== startKey) {
    const [x,z] = cursor.split(":").map(Number); cells.push({x,z});
    const parent = parents.get(cursor); if (!parent) return null; cursor = parent;
  }
  cells.reverse();
  const raw = cells.map(point);
  const canTraverse = (a: NavigationPoint,b: NavigationPoint) => {
    const steps = Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/(cellSize*.28)));
    for(let i=1;i<=steps;i++){const t=i/steps;if(!canOccupy(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}
    return true;
  };
  const result: NavigationPoint[] = [];
  let anchor = {x:startX,z:startZ}, index = 0;
  while(index<raw.length){
    let furthest=index;
    for(let candidate=raw.length-1;candidate>=index;candidate--)if(canTraverse(anchor,raw[candidate])){furthest=candidate;break;}
    result.push(raw[furthest]); anchor=raw[furthest]; index=furthest+1;
  }
  if (canTraverse(anchor,{x:targetX,z:targetZ})) result.push({x:targetX,z:targetZ});
  return result;
}
