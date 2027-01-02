import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Environment
    environment: 'node',

    // Files
    include: ['test/**/*.test.{js,mjs}'],

    // Timeout
    testTimeout: 240_000, // Para el test que crea un proyecto completo
    hookTimeout: 240_000, // Para borrar los proyectos creados

    // Setup
    setupFiles: ['dotenv/config'],

    // Behavior
    globals: false, // Usar imports explícitos
    clearMocks: true,

    // Reporting
    reporters: ['verbose', ['json', { stdout: true }]],

    // Performance
    pool: 'forks', // Para procesos que manipulan archivos
    maxWorkers: 1 // Ejecutar tests secuencialmente
  }
})
