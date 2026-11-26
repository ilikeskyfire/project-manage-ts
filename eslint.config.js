import js from '@eslint/js'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '**/prisma/**', '**/*.db*'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // 未使用变量/参数已由 tsc 的 noUnusedLocals/noUnusedParameters 覆盖
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
    },
  },
)
