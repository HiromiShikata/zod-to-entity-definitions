import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { entity, generateEntities } from '../src';
import { getRefMetadata, isPrimaryKey, isUnique } from '../src/setupZod';

describe('schema metadata isolation', () => {
  it('preserves metadata for separately created schemas', () => {
    const Target = entity({
      name: 'Target',
      columns: {
        id: z.string().pk(),
      },
    });
    const Source = entity({
      name: 'Source',
      columns: {
        id: z.string().pk(),
        code: z.string().unique(),
        targetId: z.string().ref(Target),
      },
    });

    const source = generateEntities([Target, Source]).find(
      (definition) => definition.name === 'Source'
    );

    expect(source?.properties).toEqual([
      { isReference: false, propertyType: 'PrimaryKey', name: 'id' },
      {
        isReference: false,
        propertyType: 'string',
        name: 'code',
        isUnique: true,
        isNullable: false,
        isArray: false,
        acceptableValues: null,
      },
      {
        isReference: true,
        name: 'targetId',
        targetEntityDefinitionName: 'Target',
        isUnique: false,
        isNullable: false,
        isArray: false,
        targetColumn: 'id',
      },
    ]);
  });

  it('does not mutate a schema receiver and preserves chained metadata', () => {
    const Target = entity({
      name: 'Target',
      columns: {
        id: z.string().pk(),
      },
    });
    const primaryKeyReceiver = z.string();
    const uniqueReceiver = z.string();
    const referenceReceiver = z.string();
    const primaryKeySchema = primaryKeyReceiver.pk();
    const uniqueSchema = uniqueReceiver.unique();
    const referenceSchema = referenceReceiver.ref(Target);
    const chainedPrimaryKeySchema = z.string().pk().unique();
    const chainedReferenceSchema = z.string().unique().ref(Target);

    expect(isPrimaryKey(primaryKeyReceiver)).toBe(false);
    expect(isUnique(uniqueReceiver)).toBe(false);
    expect(getRefMetadata(referenceReceiver)).toBeUndefined();
    expect(isPrimaryKey(primaryKeySchema)).toBe(true);
    expect(isUnique(uniqueSchema)).toBe(true);
    expect(getRefMetadata(referenceSchema)?.targetEntity).toBe(Target);
    expect(isPrimaryKey(chainedPrimaryKeySchema)).toBe(true);
    expect(isUnique(chainedPrimaryKeySchema)).toBe(true);
    expect(isUnique(chainedReferenceSchema)).toBe(true);
    expect(getRefMetadata(chainedReferenceSchema)?.targetEntity).toBe(Target);
  });

  it('isolates metadata when one schema instance is shared across fields', () => {
    const Target = entity({
      name: 'Target',
      columns: {
        id: z.string().pk(),
      },
    });
    const schema = z.string();
    const Source = entity({
      name: 'Source',
      columns: {
        id: schema.pk(),
        other: schema,
        u: schema.unique(),
        r: schema.ref(Target),
      },
    });

    const source = generateEntities([Target, Source]).find(
      (definition) => definition.name === 'Source'
    );

    expect(source?.properties).toEqual([
      { isReference: false, propertyType: 'PrimaryKey', name: 'id' },
      {
        isReference: false,
        propertyType: 'string',
        name: 'other',
        isUnique: false,
        isNullable: false,
        isArray: false,
        acceptableValues: null,
      },
      {
        isReference: false,
        propertyType: 'string',
        name: 'u',
        isUnique: true,
        isNullable: false,
        isArray: false,
        acceptableValues: null,
      },
      {
        isReference: true,
        name: 'r',
        targetEntityDefinitionName: 'Target',
        isUnique: false,
        isNullable: false,
        isArray: false,
        targetColumn: 'id',
      },
    ]);
  });
});
