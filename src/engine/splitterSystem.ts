import {
  CandyType,
  Train,
  Carriage,
  SplitterState,
  ConveyorBeltState,
  ConveyorBeltConfig,
  SplitterProcessResult,
  OverflowStrategy,
} from '@/types';
import { SPLITTER_CONFIG, createInitialSplitter } from '@/data/config';

function createEmptyCandyCount(): Record<CandyType, number> {
  return {
    strawberry: 0,
    lemon: 0,
    mint: 0,
    blueberry: 0,
    grape: 0,
    rainbow: 0,
    bomb: 0,
  };
}

function cloneCandyCount(obj: Record<CandyType, number>): Record<CandyType, number> {
  return { ...obj };
}

function sumCandyCount(obj: Record<CandyType, number>): number {
  return Object.values(obj).reduce((s, v) => s + v, 0);
}

export function cloneSplitter(splitter: SplitterState): SplitterState {
  return {
    ...splitter,
    belts: splitter.belts.map(b => ({
      ...b,
      config: {
        ...b.config,
        acceptedCandyTypes: [...b.config.acceptedCandyTypes],
      },
      buffer: cloneCandyCount(b.buffer),
    })),
    jammedBelts: [...splitter.jammedBelts],
    crushedCandies: cloneCandyCount(splitter.crushedCandies),
  };
}

function cloneBelt(belt: ConveyorBeltState): ConveyorBeltState {
  return {
    ...belt,
    config: {
      ...belt.config,
      acceptedCandyTypes: [...belt.config.acceptedCandyTypes],
    },
    buffer: cloneCandyCount(belt.buffer),
  };
}

export function updateBeltConfig(
  splitter: SplitterState,
  beltId: string,
  updates: Partial<ConveyorBeltConfig>
): SplitterState {
  const newSplitter = cloneSplitter(splitter);
  const belt = newSplitter.belts.find(b => b.config.id === beltId);
  if (belt) {
    belt.config = { ...belt.config, ...updates };
    return detectConflicts(newSplitter);
  }
  return newSplitter;
}

export function toggleCandyTypeOnBelt(
  splitter: SplitterState,
  beltId: string,
  candyType: CandyType
): SplitterState {
  const newSplitter = cloneSplitter(splitter);
  const belt = newSplitter.belts.find(b => b.config.id === beltId);
  if (belt) {
    const idx = belt.config.acceptedCandyTypes.indexOf(candyType);
    if (idx >= 0) {
      belt.config.acceptedCandyTypes.splice(idx, 1);
    } else {
      belt.config.acceptedCandyTypes.push(candyType);
    }
    return detectConflicts(newSplitter);
  }
  return newSplitter;
}

export function setOverflowStrategy(
  splitter: SplitterState,
  beltId: string,
  strategy: OverflowStrategy
): SplitterState {
  return updateBeltConfig(splitter, beltId, { overflowStrategy: strategy });
}

export function setPriorityCarriage(
  splitter: SplitterState,
  beltId: string,
  carriageId: string | null
): SplitterState {
  return updateBeltConfig(splitter, beltId, { priorityCarriageId: carriageId });
}

export function detectConflicts(splitter: SplitterState): SplitterState {
  const newSplitter = cloneSplitter(splitter);
  const priorityMap = new Map<string, string[]>();
  const uncoveredTypes: CandyType[] = [];

  for (const belt of newSplitter.belts) {
    belt.isJammed = false;
    belt.jammedReason = null;
    if (belt.config.priorityCarriageId) {
      if (!priorityMap.has(belt.config.priorityCarriageId)) {
        priorityMap.set(belt.config.priorityCarriageId, []);
      }
      priorityMap.get(belt.config.priorityCarriageId)!.push(belt.config.id);
    }
  }

  for (const [carriageId, beltIds] of priorityMap.entries()) {
    if (beltIds.length > 1) {
      for (const beltId of beltIds) {
        const belt = newSplitter.belts.find(b => b.config.id === beltId);
        if (belt) {
          belt.isJammed = true;
          belt.jammedReason = `优先车厢冲突：多个传送带同时指向同一车厢`;
        }
      }
    }
  }

  const basicTypes: CandyType[] = ['strawberry', 'lemon', 'mint', 'blueberry', 'grape'];
  for (const type of basicTypes) {
    const hasBelt = newSplitter.belts.some(b => b.config.acceptedCandyTypes.includes(type));
    if (!hasBelt) {
      uncoveredTypes.push(type);
    }
  }

  newSplitter.jammedBelts = newSplitter.belts.filter(b => b.isJammed).map(b => b.config.id);
  newSplitter.isGlobalJam = newSplitter.jammedBelts.length > 0;

  if (uncoveredTypes.length > 0) {
    for (const belt of newSplitter.belts) {
      if (!belt.isJammed) {
        belt.isJammed = true;
        belt.jammedReason = `以下糖果类型无传送带接收：${uncoveredTypes.join(', ')}`;
      }
    }
    newSplitter.isGlobalJam = true;
    newSplitter.jammedBelts = newSplitter.belts.map(b => b.config.id);
  }

  return newSplitter;
}

function addToBeltBuffer(belt: ConveyorBeltState, type: CandyType, count: number): number {
  const available = belt.bufferCapacity - belt.currentBufferTotal;
  const toAdd = Math.min(count, available);
  if (toAdd > 0) {
    belt.buffer[type] += toAdd;
    belt.currentBufferTotal += toAdd;
  }
  return count - toAdd;
}

function findBeltsForType(belts: ConveyorBeltState[], type: CandyType, excludeId?: string): ConveyorBeltState[] {
  return belts.filter(
    b => !b.isJammed && b.config.acceptedCandyTypes.includes(type) && b.config.id !== excludeId
  );
}

function processCandyToBelts(
  splitter: SplitterState,
  candyCounts: Record<CandyType, number>
): { splitter: SplitterState; overflow: Record<CandyType, number>; crushed: Record<CandyType, number> } {
  const newSplitter = cloneSplitter(splitter);
  const overflow = createEmptyCandyCount();
  const crushed = createEmptyCandyCount();
  const hasAnyJam = newSplitter.belts.some(b => b.isJammed);

  if (hasAnyJam) {
    const crushRate = SPLITTER_CONFIG.CRUSH_ON_JAM_RATE;
    for (const type of Object.keys(candyCounts) as CandyType[]) {
      const total = candyCounts[type];
      if (total <= 0) continue;

      const crushedCount = Math.ceil(total * crushRate);
      const remaining = total - crushedCount;
      crushed[type] += crushedCount;
      newSplitter.crushedCandies[type] += crushedCount;
      newSplitter.totalCrushed += crushedCount;

      const compatibleBelts = newSplitter.belts.filter(
        b => b.config.acceptedCandyTypes.includes(type) && !b.isJammed
      );
      let leftover = remaining;
      for (const belt of compatibleBelts) {
        if (leftover <= 0) break;
        leftover = addToBeltBuffer(belt, type, leftover);
      }
      if (leftover > 0) {
        const jammedBelts = newSplitter.belts.filter(
          b => b.config.acceptedCandyTypes.includes(type) && b.isJammed
        );
        for (const belt of jammedBelts) {
          if (leftover <= 0) break;
          leftover = addToBeltBuffer(belt, type, leftover);
        }
      }
      overflow[type] += leftover;
    }
    newSplitter.scorePenaltyRate = Math.max(newSplitter.scorePenaltyRate, SPLITTER_CONFIG.JAM_PENALTY_RATE);
    return { splitter: newSplitter, overflow, crushed };
  }

  for (const type of Object.keys(candyCounts) as CandyType[]) {
    let remaining = candyCounts[type];
    if (remaining <= 0) continue;

    const primaryBelts = findBeltsForType(newSplitter.belts, type);
    if (primaryBelts.length === 0) {
      overflow[type] += remaining;
      continue;
    }

    for (const belt of primaryBelts) {
      if (remaining <= 0) break;
      remaining = addToBeltBuffer(belt, type, remaining);
    }

    if (remaining > 0) {
      for (const belt of primaryBelts) {
        if (remaining <= 0) break;
        if (belt.config.overflowStrategy === 'hold') {
          belt.isJammed = true;
          belt.jammedReason = `${type} 糖果超出暂存容量，传送带已堵塞`;
          const leftover = addToBeltBuffer(belt, type, remaining);
          const crushCount = Math.ceil(leftover * SPLITTER_CONFIG.CRUSH_ON_JAM_RATE);
          if (crushCount > 0) {
            crushed[type] += crushCount;
            newSplitter.crushedCandies[type] += crushCount;
            newSplitter.totalCrushed += crushCount;
            newSplitter.scorePenaltyRate = Math.max(newSplitter.scorePenaltyRate, SPLITTER_CONFIG.JAM_PENALTY_RATE);
          }
          overflow[type] += leftover - crushCount;
          remaining = 0;
        } else if (belt.config.overflowStrategy === 'discard') {
          overflow[type] += remaining;
          remaining = 0;
        } else if (belt.config.overflowStrategy === 'redistribute') {
          const otherBelts = findBeltsForType(newSplitter.belts, type, belt.config.id);
          for (const other of otherBelts) {
            if (remaining <= 0) break;
            remaining = addToBeltBuffer(other, type, remaining);
          }
          if (remaining > 0) {
            overflow[type] += remaining;
            remaining = 0;
          }
        }
      }
    }
  }

  newSplitter.jammedBelts = newSplitter.belts.filter(b => b.isJammed).map(b => b.config.id);
  newSplitter.isGlobalJam = newSplitter.jammedBelts.length === newSplitter.belts.length;

  return { splitter: newSplitter, overflow, crushed };
}

function loadBufferToTrain(
  splitter: SplitterState,
  train: Train
): { splitter: SplitterState; train: Train; loaded: Record<CandyType, number>; totalLoaded: number } {
  const newSplitter = cloneSplitter(splitter);
  const newTrain = { ...train, carriages: train.carriages.map(c => ({ ...c })) };
  const loaded = createEmptyCandyCount();
  let totalLoaded = 0;

  const sortedBelts = [...newSplitter.belts].sort((a, b) => {
    if (a.config.priorityCarriageId && !b.config.priorityCarriageId) return -1;
    if (!a.config.priorityCarriageId && b.config.priorityCarriageId) return 1;
    return 0;
  });

  for (const belt of sortedBelts) {
    const beltCopy = cloneBelt(belt);
    const beltOrig = newSplitter.belts.find(b => b.config.id === belt.config.id)!;

    let carriages: Carriage[] = [];
    if (belt.config.priorityCarriageId) {
      const priority = newTrain.carriages.find(c => c.id === belt.config.priorityCarriageId);
      if (priority) {
        carriages = [priority];
        const others = newTrain.carriages.filter(c => c.id !== belt.config.priorityCarriageId);
        carriages = [...carriages, ...others];
      } else {
        carriages = newTrain.carriages;
      }
    } else {
      carriages = newTrain.carriages;
    }

    for (const type of Object.keys(beltCopy.buffer) as CandyType[]) {
      let remaining = beltCopy.buffer[type];
      if (remaining <= 0) continue;

      const compatibleCars = carriages.filter(c => c.candyType === type);
      for (const car of compatibleCars) {
        if (remaining <= 0) break;
        const space = car.capacity - car.currentLoad;
        const toLoad = Math.min(remaining, space);
        if (toLoad > 0) {
          car.currentLoad += toLoad;
          beltOrig.buffer[type] -= toLoad;
          beltOrig.currentBufferTotal -= toLoad;
          loaded[type] += toLoad;
          totalLoaded += toLoad;
          remaining -= toLoad;
        }
      }
    }
  }

  return { splitter: newSplitter, train: newTrain, loaded, totalLoaded };
}

export function clearJam(splitter: SplitterState, beltId?: string): SplitterState {
  const newSplitter = cloneSplitter(splitter);
  const beltsToClear = beltId
    ? newSplitter.belts.filter(b => b.config.id === beltId)
    : newSplitter.belts;

  for (const belt of beltsToClear) {
    belt.isJammed = false;
    belt.jammedReason = null;
  }

  newSplitter.jammedBelts = [];
  newSplitter.isGlobalJam = false;

  return detectConflicts(newSplitter);
}

export function flushAllBuffersToTrain(
  splitter: SplitterState,
  train: Train
): { splitter: SplitterState; train: Train; loaded: Record<CandyType, number>; overflow: Record<CandyType, number> } {
  let newSplitter = cloneSplitter(splitter);
  let newTrain = { ...train };
  const totalLoaded = createEmptyCandyCount();
  const totalOverflow = createEmptyCandyCount();

  let retries = 0;
  const maxRetries = SPLITTER_CONFIG.HOLD_MAX_RETRIES;

  while (retries < maxRetries) {
    const { splitter: s2, train: t2, loaded, totalLoaded: tl } = loadBufferToTrain(newSplitter, newTrain);
    newSplitter = s2;
    newTrain = t2;

    if (tl === 0) break;

    for (const type of Object.keys(loaded) as CandyType[]) {
      totalLoaded[type] += loaded[type];
    }
    retries++;
  }

  for (const belt of newSplitter.belts) {
    for (const type of Object.keys(belt.buffer) as CandyType[]) {
      if (belt.buffer[type] > 0) {
        totalOverflow[type] += belt.buffer[type];
      }
    }
  }

  return { splitter: newSplitter, train: newTrain, loaded: totalLoaded, overflow: totalOverflow };
}

export function processCandiesThroughSplitter(
  splitter: SplitterState,
  train: Train,
  candyCounts: Record<CandyType, number>
): { result: SplitterProcessResult; train: Train } {
  const { splitter: splitterAfterBuffer, overflow: bufferOverflow, crushed } =
    processCandyToBelts(splitter, candyCounts);

  const combinedOverflow = createEmptyCandyCount();
  for (const type of Object.keys(bufferOverflow) as CandyType[]) {
    combinedOverflow[type] += bufferOverflow[type];
  }

  return {
    result: {
      splitter: splitterAfterBuffer,
      candyLoadedToTrain: createEmptyCandyCount(),
      overflow: combinedOverflow,
      crushed,
      totalLoaded: 0,
    },
    train,
  };
}

export { createInitialSplitter };
