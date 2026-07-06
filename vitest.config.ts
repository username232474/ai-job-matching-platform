import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

const root = path.resolve(__dirname);

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'node',           // use node for backend/unit tests
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/tests/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'node_modules/',
        '.next/',
        'vitest.config.ts',
        'vitest.setup.ts',
        'src/tests/**',
      ],
    },
  },
  resolve: {
    alias: {
      '@':           root,
      '@backend':    path.resolve(root, 'src/backend'),
      '@frontend':   path.resolve(root, 'src/frontend'),
      '@shared':     path.resolve(root, 'src/shared'),
      // Named sub-aliases used in route files
      '@/components': path.resolve(root, 'src/frontend/components'),
      '@/contexts':   path.resolve(root, 'src/frontend/contexts'),
      '@/lib/ai':     path.resolve(root, 'src/backend/lib/ai'),
      '@/lib/analytics': path.resolve(root, 'src/backend/lib/analytics'),
      '@/lib/applications': path.resolve(root, 'src/backend/lib/applications'),
      '@/lib/auth':   path.resolve(root, 'src/backend/lib/auth'),
      '@/lib/db':     path.resolve(root, 'src/backend/lib/db'),
      '@/lib/email':  path.resolve(root, 'src/backend/lib/email'),
      '@/lib/jobs':   path.resolve(root, 'src/backend/lib/jobs'),
      '@/lib/matching': path.resolve(root, 'src/backend/lib/matching'),
      '@/lib/middleware': path.resolve(root, 'src/backend/lib/middleware'),
      '@/lib/mock':   path.resolve(root, 'src/frontend/lib/mock'),
      '@/lib/monitoring': path.resolve(root, 'src/backend/lib/monitoring'),
      '@/lib/mui':    path.resolve(root, 'src/frontend/lib/mui'),
      '@/lib/queues': path.resolve(root, 'src/backend/lib/queues'),
      '@/lib/search': path.resolve(root, 'src/backend/lib/search'),
      '@/lib/services': path.resolve(root, 'src/backend/lib/services'),
      '@/lib/skills': path.resolve(root, 'src/backend/lib/skills'),
      '@/lib/workers': path.resolve(root, 'src/backend/lib/workers'),
    },
  },
});
