import { randomUUID } from 'node:crypto'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => {
  const buildId = command === 'build' ? randomUUID() : null
  return {
    plugins: [
      react(),
      {
        name: 'nyx-build-version',
        apply: 'build',
        generateBundle() {
          this.emitFile({
            type: 'asset',
            fileName: 'version.json',
            source: JSON.stringify({ buildId }),
          })
        },
      },
    ],
    define: {
      'import.meta.env.VITE_NYX_BUILD_ID': JSON.stringify(buildId),
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: './src/test/setup.js',
      pool: 'forks',
      fileParallelism: false,
    },
  }
})
