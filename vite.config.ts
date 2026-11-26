import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';

// Standalone: no monorepo source aliases. `flint-chart` and its sub-paths
// (`flint-chart/react`, `flint-chart/test-data`) resolve to the installed npm
// package. dedupe keeps a single React instance, which flint-chart/react needs.
export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
  },
  server: {
    port: 5274,
  },
});
