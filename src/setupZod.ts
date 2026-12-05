/**
 * Extends Zod schemas with metadata methods using declaration merging
 */
import { z } from 'zod';

// Symbols for metadata storage to avoid property name conflicts
const PK_SYMBOL = Symbol('zod-entity-pk');
const UNIQUE_SYMBOL = Symbol('zod-entity-unique');
const REF_SYMBOL = Symbol('zod-entity-ref');

export const METADATA_SYMBOLS = {
  PK: PK_SYMBOL,
  UNIQUE: UNIQUE_SYMBOL,
  REF: REF_SYMBOL,
} as const;

export type RefMetadata = {
  targetEntity: z.ZodTypeAny;
  targetColumn: string;
};

// Declare module augmentation for Zod types
declare module 'zod' {
  interface ZodType {
    [PK_SYMBOL]?: boolean;
    [UNIQUE_SYMBOL]?: boolean;
    [REF_SYMBOL]?: RefMetadata;

    pk(): this;
    unique(): this;
    ref(targetEntity: z.ZodTypeAny, targetColumn?: string): this;
  }
}

// Implement the methods on ZodType prototype
z.ZodType.prototype.pk = function () {
  const next = this.clone();
  copyMetadata(this, next);
  next[PK_SYMBOL] = true;
  return next;
};

z.ZodType.prototype.unique = function () {
  const next = this.clone();
  copyMetadata(this, next);
  next[UNIQUE_SYMBOL] = true;
  return next;
};

z.ZodType.prototype.ref = function (targetEntity: z.ZodTypeAny, targetColumn = 'id') {
  const next = this.clone();
  copyMetadata(this, next);
  next[REF_SYMBOL] = { targetEntity, targetColumn };
  return next;
};

function copyMetadata(source: z.ZodTypeAny, target: z.ZodTypeAny): void {
  if (source[PK_SYMBOL] !== undefined) {
    target[PK_SYMBOL] = source[PK_SYMBOL];
  }
  if (source[UNIQUE_SYMBOL] !== undefined) {
    target[UNIQUE_SYMBOL] = source[UNIQUE_SYMBOL];
  }
  if (source[REF_SYMBOL] !== undefined) {
    target[REF_SYMBOL] = source[REF_SYMBOL];
  }
}

/**
 * Helper functions to check metadata
 */
export function isPrimaryKey(schema: z.ZodTypeAny): boolean {
  return schema[PK_SYMBOL] === true;
}

export function isUnique(schema: z.ZodTypeAny): boolean {
  return schema[UNIQUE_SYMBOL] === true;
}

export function getRefMetadata(schema: z.ZodTypeAny): RefMetadata | undefined {
  return schema[REF_SYMBOL];
}
