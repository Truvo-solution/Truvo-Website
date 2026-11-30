import { describe, expect, it } from 'vitest';
import { checkDependency } from './architecture-policy.mjs';

describe('architecture boundaries', () => {
  it.each([
    ['src/shared/ui/Button.tsx', 'src/features/contact/domain/types.ts'],
    ['src/features/contact/domain/types.ts', 'src/features/contact/presentation/Form.tsx'],
    ['src/features/contact/application/submit.ts', 'src/features/contact/infrastructure/http.ts'],
    ['src/features/work/presentation/Card.tsx', 'src/features/contact/domain/types.ts'],
    ['src/app/page.tsx', 'src/features/work/presentation/WorkSection.tsx'],
    ['src/features/contact/infrastructure/http.ts', 'src/features/contact/application/state.ts'],
  ])('rejects forbidden dependency %s -> %s', (source, target) => {
    expect(checkDependency(source, target)).not.toBeNull();
  });
  it.each([
    ['src/features/contact/application/submit.ts', 'src/features/contact/domain/ContactGateway.ts'],
    [
      'src/features/contact/infrastructure/http.ts',
      'src/features/contact/domain/ContactGateway.ts',
    ],
    ['src/app/page.tsx', 'src/widgets/homepage/index.ts'],
    ['src/widgets/homepage/presentation/Homepage.tsx', 'src/features/work/index.ts'],
    ['src/features/work/presentation/Card.tsx', 'src/shared/ui/Button.tsx'],
  ])('allows dependency %s -> %s', (source, target) => {
    expect(checkDependency(source, target)).toBeNull();
  });
});
