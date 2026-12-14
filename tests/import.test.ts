// Importing the library must not throw when Steam's modules are missing or renamed.
declare const require: (id: string) => any;

// Steam provides React at runtime; it is not installed here.
jest.mock('react', () => ({ createElement: () => null, Fragment: 'Fragment' }), { virtual: true });
jest.mock('react/jsx-runtime', () => ({ jsx: () => null, jsxs: () => null, Fragment: 'Fragment' }), { virtual: true });

describe('import without Steam modules', () => {
  beforeAll(() => {
    (globalThis as any).window = {
      webpackChunksteamui: { push: ([, , init]: any) => init(Object.assign(() => undefined, { m: {} })) },
      SP_REACT: {},
      SP_REACTDOM: { version: '19.1.1' },
    };
    jest.spyOn(console, 'warn').mockImplementation(() => {});
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });
  afterAll(() => {
    jest.restoreAllMocks();
    delete (globalThis as any).window;
  });

  it('exports every name with undefined components', () => {
    const ui = require('../src');
    expect(ui.ButtonItem).toBeUndefined();
    expect(ui.PanelSectionRow).toBeUndefined();
    expect(typeof ui.Navigation).toBe('object');
  });
});
