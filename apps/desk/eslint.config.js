import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },
  {
    // Hard rule (CLAUDE.md): no native <select>. Use the Select or Combobox component.
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: "JSXOpeningElement[name.name='select']", message: 'No native <select>: use ChoiceCards or Segmented from @tradebridge/ui.' },
      ],
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['**/native-select'], message: 'No native selects: use ChoiceCards or Segmented from @tradebridge/ui.' }] },
      ],
    },
  },
])
