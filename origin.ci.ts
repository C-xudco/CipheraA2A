import { origin } from '@origin/ci'

origin({
  on: { pull_request: true, push: { branches: ['main'] } },
  jobs: {
    check: {
      image: 'node:22',
      inputs: [
        'src/**',
        'tests/**',
        'package.json',
        'package-lock.json',
        'tsconfig*.json',
        'vite.config.ts',
        'vitest.config.ts',
        'ciphera2a.config.json',
        'index.html',
        '.oxlintrc.json',
        '.prettierrc',
        '.prettierignore',
      ],
      egress: { allow: ['registry.npmjs.org'] },
      steps: ['npm ci', 'npm run lint', 'npm run format:check', 'npm test', 'npm run build'],
    },
  },
})
