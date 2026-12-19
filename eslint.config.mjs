import path from 'node:path';
import url from 'node:url';

import eslint from '@eslint/js';
import eslintConfig from 'eslint/config';
import eslintPluginJsdoc from 'eslint-plugin-jsdoc';
import eslintPluginSimpleImportSort from 'eslint-plugin-simple-import-sort';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const __filename = url.fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default eslintConfig.defineConfig([
  {
    ignores: [
      '.*/**',
      'build/**',
      'build-*/**',
      // Browser scripts that are concatenated into the site as-is
      'src/static/**',
    ],
  },

  // @typescript-eslint
  eslint.configs.recommended,
  {
    files: ['**/*.{js,ts}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
  },
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    rules: {
      // Conflicts between @typescript-eslint plugins 😡
      '@typescript-eslint/non-nullable-type-assertion-style': 'off',

      // Personal preferences
      '@typescript-eslint/no-misused-promises': [
        'error',
        {
          // Allow passing async functions to places that don't explicitly accept them, such as
          // setTimeout()
          checksVoidReturn: false,
        },
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        {
          allow: ['unknown'],
          allowNever: true,
        },
      ],
    },
  },
  {
    ignores: ['**/*.ts'],
    ...tseslint.configs.disableTypeChecked,
  },

  // Third party configs
  eslintPluginJsdoc.configs['flat/recommended-typescript-error'],
  {
    plugins: {
      'simple-import-sort': eslintPluginSimpleImportSort,
    },
  },

  // Language options
  {
    files: ['**/*.mjs'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
  },

  // Rule overrides
  {
    // Rules for all JavaScript files
    rules: {
      // ***** Imports *****
      'simple-import-sort/exports': 'error',
      'simple-import-sort/imports': 'error',

      // ***** JSDoc *****
      'jsdoc/require-jsdoc': [
        'error',
        {
          // Require on public parts of classes
          checkConstructors: false,

          contexts: [
            'ClassDeclaration',
            // TODO(cemmer): require private methods as well
            'MethodDefinition[accessibility!=private][key.name!=/^(get|set|with)[A-Z][a-zA-Z]+/]',
          ],
        },
      ],
      'jsdoc/require-param': 'off',
      'jsdoc/require-returns': 'off',
      'jsdoc/no-blank-blocks': 'error',
      // TODO(cemmer): 'jsdoc/tag-lines': ['error', 'never', { startLines: 1 }],

      // ***** Promises *****

      // ***** Functions *****

      // ***** Errors *****

      // ***** Operands *****
      eqeqeq: 'error',

      // ***** Control Structures *****
      curly: ['error', 'all'],

      // ***** Conditionals *****

      // ***** Loops *****

      // ***** Objects *****

      // ***** Arrays *****

      // ***** Numbers *****

      // ***** Strings *****
      'prefer-template': 'error',

      // ********** Recommended Overrides **********

      // ***** ESLint:recommended *****
      // Referencing ASCII characters <32 is entirely legitimate
      'no-control-regex': 'off',
      // Also check the app's own exceptions, and don't let catch blocks discard the caught error
      'preserve-caught-error': [
        'error',
        {
          requireCatchParameter: true,
        },
      ],
    },
  },
  {
    // Rules for TypeScript files
    files: ['**/*.ts'],
    rules: {
      // ***** Types *****

      // ***** Imports *****
      '@typescript-eslint/consistent-type-exports': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',

      // ***** Promises *****
      // Require any function or method that returns a Promise to be marked async.
      '@typescript-eslint/promise-function-async': ['error'],
      // Be even more strict than @typescript-eslint/strict-type-checked
      '@typescript-eslint/return-await': ['error', 'always'],

      // ***** Interfaces *****
      '@typescript-eslint/method-signature-style': 'error',

      // ***** Classes *****
      '@typescript-eslint/explicit-member-accessibility': ['error', { accessibility: 'no-public' }],
      '@typescript-eslint/prefer-readonly': 'error',
      // A lot of utility classes contain private functions that shouldn't be exposed
      '@typescript-eslint/no-extraneous-class': [
        'error',
        {
          allowStaticOnly: true,
        },
      ],
      // TODO(cemmer)
      '@typescript-eslint/no-misused-spread': 'off',

      // ***** Functions *****
      // Require explicit return types on functions and class methods.
      '@typescript-eslint/explicit-function-return-type': 'error',

      // ***** Conditionals *****
      // Don't allow unnecessary conditional checks, such as when a value is always true, which can also help catch cases
      // such as accidentally checking `if([]){}` vs. `if([].length){}`
      '@typescript-eslint/strict-boolean-expressions': [
        'error',
        {
          allowAny: true,
          allowNullableBoolean: true,
          allowNullableString: true,
        },
      ],

      // ***** Objects *****
      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          // ***** @ESLint/js defaults *****
          vars: 'all',
          caughtErrors: 'all',
          reportUsedIgnorePattern: false,
          // ***** Overrides *****
          args: 'all',
          argsIgnorePattern: '^_',
          // Allow the use of destructuring to remove keys from an object
          ignoreRestSiblings: true,
        },
      ],

      // ********** Recommended Overrides **********

      // ***** plugin:@typescript-eslint/strict-type-checked *****
      // There are a few places where this needs to be allowed, but only a few, so warn on them
      '@typescript-eslint/no-floating-promises': 'warn',
      // There are a few places where this needs to be allowed, but only a few, so warn on them
      '@typescript-eslint/no-unused-expressions': 'warn',
      '@typescript-eslint/no-unnecessary-type-arguments': 'off',
    },
  },

  // ********** Overrides for this repository's existing code style **********
  {
    files: ['**/*.ts'],
    rules: {
      // `||` is intentionally used so that empty strings fall back to defaults
      '@typescript-eslint/prefer-nullish-coalescing': ['error', { ignorePrimitives: { string: true } }],
    },
  },
]);
