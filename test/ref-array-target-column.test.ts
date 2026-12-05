import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { entity, generateEntities } from '../src';

describe('reference array and target column metadata', () => {
  const Target = entity({
    name: 'Target',
    columns: {
      id: z.string().pk(),
    },
  });

  it.each([
    ['array around reference', z.array(z.string().ref(Target)), true, 'id'],
    ['array after reference', z.string().ref(Target).array(), true, 'id'],
    ['non-array reference', z.string().ref(Target), false, 'id'],
    ['custom target column', z.string().ref(Target, 'userId'), false, 'userId'],
    ['reference then nullable', z.string().ref(Target, 'userId').nullable(), false, 'userId'],
    ['nullable then reference', z.string().nullable().ref(Target, 'userId'), false, 'userId'],
  ])('%s', (_, schema, isArray, targetColumn) => {
    const Source = entity({
      name: 'Source',
      columns: {
        id: z.string().pk(),
        target: schema,
      },
    });

    const source = generateEntities([Target, Source]).find(
      (definition) => definition.name === 'Source'
    );
    const target = source?.properties.find((property) => property.name === 'target');

    expect(target).toMatchObject({
      isReference: true,
      name: 'target',
      targetEntityDefinitionName: 'Target',
      isUnique: false,
      isNullable: isArray ? false : expect.any(Boolean),
      isArray,
      targetColumn,
    });
  });
});
