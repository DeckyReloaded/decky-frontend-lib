import { createClassFiller, cssClasses, pickClassVersion } from '../src/utils/classData/runtime';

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

  it('neither replaces nor adds from a module that shares only some names', () => {
    const fill = createClassFiller(live);
    const table = { Title: 'old', Body: 'old', A: '1', B: '2', C: '3', D: '4' };
    expect(fill(table)).toEqual(table);
  });

  it('never overwrites a hash that exists in the live style sheets', () => {
    // the table's own module was not found (a partial load), but its CSS is in the document
    const partial = [{ Title: 'other-title', Body: 'other-body', Label: 'other-label' }];
    let reads = 0;
    const css = () => (reads++, ['right-title', 'right-body']);
    const fill = createClassFiller(partial, css);
    expect(fill({ Title: 'right-title', Body: 'right-body', Label: 'stale' })).toEqual({
      Title: 'right-title',
      Body: 'right-body',
      Label: 'other-label',
    });
    fill({ Title: 'right-title', Body: 'right-body' });
    expect(reads).toBe(1);
  });

  it('does not read the style sheets when every hash is in a live module', () => {
    const css = jest.fn(() => []);
    createClassFiller(live, css)({ Title: 'new-title', Body: 'new-body' });
    expect(css).not.toHaveBeenCalled();
  });
});

describe('cssClasses', () => {
  it('collects class names and skips sheets it may not read', () => {
    const doc = {
      styleSheets: [
        { cssRules: [{ cssText: '.a_1-B:hover > .c, div.-d { color: red; width: 1.5em }' }] },
        {
          get cssRules(): never {
            throw new Error('SecurityError');
          },
        },
        { cssRules: [{ cssText: '@media (max-width: 10px) { .e { top: 0 } }' }] },
      ],
    };
    expect([...cssClasses(doc)].sort()).toEqual(['-d', 'a_1-B', 'c', 'e']);
    expect(cssClasses(undefined).size).toBe(0);
  });
});
