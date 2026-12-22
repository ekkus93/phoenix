// ESLint flat config. Run with `npm run lint` (or `npx eslint <paths>`).
import js from '@eslint/js';
import globals from 'globals';

// Code that runs on the robot's factory Node 4.1.2 / 6.9.2 runtimes: CommonJS
// only. The legacy-runtime tests execute these files under those Node binaries;
// this block catches mistakes earlier at parse time.
const ROBOT_FILES = [
  'scripts/robot-client/**/*.{js,cjs}',
  'scripts/robot-client-src/**/*.{js,cjs}',
  'deploy/robot-patches/**/*.js',
  'tools/skill-kit/templates/**/*.js',
];

export default [
  {
    ignores: [
      '**/node_modules/**',
      '.parity/**',
      // Archived reference captures and recorded evidence: original bytes.
      'docs/parity/evidence/**',
      'docs/parity/reviews/**',
      'packages/nlu/resources/rules-src/**',
      'packages/skills/resources/views/**',
      // Vendored third-party code.
      '**/vendor/**',
      // Generated from scripts/robot-client-src by `npm run build:robot-wifi-patcher`.
      'scripts/robot-client/patch-ssm-wifi-check.cjs',
      'packages/ota/data/**',
    ],
  },
  js.configs.recommended,
  {
    linterOptions: { reportUnusedDisableDirectives: 'warn' },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: { ...globals.node },
    },
  },
  {
    rules: {
      // Errors are reserved for likely bugs; cleanup-style findings warn so
      // `npm run lint` stays usable on the existing tree.
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none', ignoreRestSiblings: true, varsIgnorePattern: '^_' }],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-useless-escape': 'warn',
      'no-useless-assignment': 'warn',
      'no-prototype-builtins': 'warn',
      'preserve-caught-error': 'warn',
      'no-useless-catch': 'warn',
      'no-unassigned-vars': 'warn',
      'no-regex-spaces': 'warn',
      // `while (true)` / `do … while (true)` loops with explicit breaks are idiomatic here.
      'no-constant-condition': ['error', { checkLoops: false }],
      // Protocol parsers and sanitizers match control characters on purpose.
      'no-control-regex': 'off',
    },
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
  },
  {
    files: ['packages/account/portal/**/*.js'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    // Playwright page.evaluate() callbacks run in the browser.
    files: [
      'packages/account/portal/test/**',
      'packages/account/test/*Browser.test.js',
      'scripts/**/portal-*smoke*.mjs',
    ],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['packages/account/portal/sw.js'],
    languageOptions: { sourceType: 'script', globals: { ...globals.serviceworker } },
  },
  {
    files: ROBOT_FILES,
    languageOptions: {
      ecmaVersion: 2015,
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
      },
    },
  },
  {
    // Host-only test (not in legacy-runtime.test.mjs's Node 4/6 list).
    files: ['scripts/robot-client/test-repoint-cloud-config.cjs'],
    languageOptions: { ecmaVersion: 'latest' },
  },
  {
    // Fragment rendered into the stock installer by bake_jibo_io_native_image.py;
    // these names come from the placeholders and the surrounding installer.
    files: ['deploy/robot-patches/ota-apply-gate.js'],
    languageOptions: {
      globals: {
        __PHOENIX_OTA_GATE_CONFIG__: 'readonly',
        __PHOENIX_OTA_VERSION_HELPERS__: 'readonly',
        _phoenixOtaCmpVersion: 'readonly',
        _phoenixOtaInstalledVersion: 'readonly',
        fs: 'readonly',
        common: 'readonly',
        work_state: 'readonly',
        syslog: 'readonly',
      },
    },
  },
];
