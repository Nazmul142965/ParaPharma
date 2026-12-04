import type { BatchAllocation, StockBatch } from '../models';
import { toUtcYmd } from '../../shared/lib/format';

/** A shop listing is stale when stock was not reconfirmed within 24h. */
export const STALE_THRESHOLD_MS = 24 * 60 * 60 * 1000;

export function isBatchExpired(
  expiryDate: string,
  nowMs: number = Date.now()
): boolean {
  return expiryDate <= toUtcYmd(nowMs);
}

export function isListingStale(
  lastStockUpdateAt: string,
  nowMs: number = Date.now()
): boolean {
  const parsed = Date.parse(lastStockUpdateAt);
  if (Number.isNaN(parsed)) {
    return true;
  }
  return nowMs - parsed > STALE_THRESHOLD_MS;
}

export function getAvailableUnits(
  shopId: string,
  variantId: string,
  batches: StockBatch[],
  nowMs: number = Date.now()
): {
  totalNonExpiredUnits: number;
  reservedUnits: number;
  availableUnits: number;
  expiredUnitsExcluded: number;
  earliestValidExpiry: string | null;
} {
  let totalNonExpiredUnits = 0;
  let reservedUnits = 0;
  let expiredUnitsExcluded = 0;
  let earliestValidExpiry: string | null = null;

  for (const batch of batches) {
    if (batch.shopId !== shopId || batch.variantId !== variantId) {
      continue;
    }
    if (isBatchExpired(batch.expiryDate, nowMs)) {
      expiredUnitsExcluded += Math.max(0, batch.totalUnits);
      continue;
    }
    const total = Math.max(0, batch.totalUnits);
    const reserved = Math.max(0, batch.reservedUnits);
    totalNonExpiredUnits += total;
    reservedUnits += reserved;

    if (total - reserved > 0) {
      if (earliestValidExpiry === null || batch.expiryDate < earliestValidExpiry) {
        earliestValidExpiry = batch.expiryDate;
      }
    }
  }

  const availableUnits = Math.max(0, totalNonExpiredUnits - reservedUnits);

  return {
    totalNonExpiredUnits,
    reservedUnits,
    availableUnits,
    expiredUnitsExcluded,
    earliestValidExpiry,
  };
}

export function allocateFefoUnits(
  shopId: string,
  variantId: string,
  unitsNeeded: number,
  batches: StockBatch[],
  nowMs: number = Date.now()
): BatchAllocation[] | null {
  if (unitsNeeded <= 0) {
    return null;
  }

  const candidateBatches = batches
    .filter(
      (b) =>
        b.shopId === shopId &&
        b.variantId === variantId &&
        !isBatchExpired(b.expiryDate, nowMs) &&
        b.totalUnits - b.reservedUnits > 0
    )
    .sort((a, b) => {
      if (a.expiryDate !== b.expiryDate) {
        return a.expiryDate.localeCompare(b.expiryDate);
      }
      if (a.receivedAt !== b.receivedAt) {
        return a.receivedAt.localeCompare(b.receivedAt);
      }
      return a.id.localeCompare(b.id);
    });

  let remaining = unitsNeeded;
  const allocations: BatchAllocation[] = [];

  for (const batch of candidateBatches) {
    if (remaining <= 0) {
      break;
    }
    const availableInBatch = batch.totalUnits - batch.reservedUnits;
    const take = Math.min(remaining, availableInBatch);
    if (take > 0) {
      allocations.push({ batchId: batch.id, units: take });
      remaining -= take;
    }
  }

  if (remaining > 0) {
    return null;
  }
  return allocations;
}

/* ------------------------------------------------------------------ */
/* Ledger mutations (pure: return a new batch array)                   */
/* ------------------------------------------------------------------ */

function sumByBatch(allocations: BatchAllocation[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const alloc of allocations) {
    map.set(alloc.batchId, (map.get(alloc.batchId) ?? 0) + alloc.units);
  }
  return map;
}

function mapAllocated(
  batches: StockBatch[],
  allocations: BatchAllocation[],
  apply: (batch: StockBatch, units: number) => StockBatch
): StockBatch[] {
  const byBatch = sumByBatch(allocations);
  return batches.map((batch) => {
    const units = byBatch.get(batch.id);
    return units ? apply(batch, units) : batch;
  });
}

/** Online order placed: hold units without removing them from stock. */
export function reserveUnits(batches: StockBatch[], allocations: BatchAllocation[]): StockBatch[] {
  return mapAllocated(batches, allocations, (b, units) => ({
    ...b,
    reservedUnits: b.reservedUnits + units,
  }));
}

/** Reserved units invoiced: remove from both stock and reservation. */
export function consumeReservedUnits(
  batches: StockBatch[],
  allocations: BatchAllocation[]
): StockBatch[] {
  return mapAllocated(batches, allocations, (b, units) => ({
    ...b,
    totalUnits: Math.max(0, b.totalUnits - units),
    reservedUnits: Math.max(0, b.reservedUnits - units),
  }));
}

/** Order declined: give held units back. */
export function releaseReservedUnits(
  batches: StockBatch[],
  allocations: BatchAllocation[]
): StockBatch[] {
  return mapAllocated(batches, allocations, (b, units) => ({
    ...b,
    reservedUnits: Math.max(0, b.reservedUnits - units),
  }));
}

/** Walk-in counter sale: deduct unreserved units directly. */
export function deductCounterSale(
  batches: StockBatch[],
  allocations: BatchAllocation[]
): StockBatch[] {
  return mapAllocated(batches, allocations, (b, units) => ({
    ...b,
    totalUnits: Math.max(b.reservedUnits, b.totalUnits - units),
  }));
}
