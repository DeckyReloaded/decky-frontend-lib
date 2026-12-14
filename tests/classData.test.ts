import { createClassFiller, pickClassVersion } from '../src/utils/classData/runtime';

describe('pickClassVersion', () => {
  beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  it('picks the newest table not newer than CLSTAMP', () => {
    expect(pickClassVersion([300, 100, 200], '250')).toBe(200);
    expect(pickClassVersion([100, 200], '200')).toBe(200);
  });

  it('falls back to the newest table for a missing, unparsable or older CLSTAMP', () => {
    expect(pickClassVersion([100, 200], undefined)).toBe(200);
    expect(pickClassVersion([100, 200], 'abc')).toBe(200);
    expect(pickClassVersion([100, 200], '50')).toBe(200);
    expect(console.warn).toHaveBeenCalledTimes(3);
  });
});

describe('createClassFiller', () => {
  const live: Record<string, string>[] = [
    { Title: 'new-title', Body: 'new-body', Footer: 'new-footer', Extra: 'new-extra' },
    { Title: 'other-title', Unrelated: 'x' },
  ];

  it('keeps hashes that still exist', () => {
    const fill = createClassFiller(live);
    expect(fill({ Title: 'new-title', Body: 'new-body' })).toMatchObject({ Title: 'new-title', Body: 'new-body' });
  });

  it('replaces stale hashes from the module with the most shared names', () => {
    const fill = createClassFiller(live);
    expect(fill({ Title: 'old-title', Body: 'old-body', Footer: 'new-footer' })).toEqual({
      Title: 'new-title',
      Body: 'new-body',
      Footer: 'new-footer',
      Extra: 'new-extra',
    });
  });

  it('accepts multi-class values when every part exists', () => {
    const fill = createClassFiller(live);
    expect(fill({ Title: 'new-title new-body', Body: 'new-body' }).Title).toBe('new-title new-body');
  });

  it('leaves tables unchanged without live data or without a matching module', () => {
    expect(createClassFiller([])({ Title: 'old' })).toEqual({ Title: 'old' });
    expect(createClassFiller(live)({ Nothing: 'a', Matches: 'b' })).toEqual({ Nothing: 'a', Matches: 'b' });
    expect(createClassFiller(live)(undefined)).toEqual({});
  });

  it('does not add names from a weak match', () => {
    const fill = createClassFiller(live);
    const out = fill({ Title: 'old', Body: 'old', A: '1', B: '2', C: '3', D: '4' });
    expect(out.Title).toBe('new-title');
    expect(out.Extra).toBeUndefined();
  });
});
