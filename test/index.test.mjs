import { exec } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { promisify } from 'node:util'

import prompts from 'prompts'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

const require = createRequire(import.meta.url)
const main = require('../lib')
const execAsync = promisify(exec)

// Runs a command inside a generated project, as its user would: without the
// variables this Vitest process sets for itself. Rejects on a non-zero exit.
const runIn = async (projectName, command) => {
  const env = Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(VITEST|TEST$|NODE_ENV$|npm_)/.test(key)
    )
  )
  const { stdout, stderr } = await execAsync(command, {
    cwd: join(__dirname, '..', projectName),
    env
  })

  return `${stdout}${stderr}`
}

// Every command a generated project ships must work right after generation
const itShouldWorkOutOfTheBox = (projectName, getInstallErrors) => {
  it('Should install its dependencies without errors', () => {
    expect(getInstallErrors()).toStrictEqual([])
  })

  it('Should build', async () => {
    await runIn(projectName, 'npm run build')
    expect(await runIn(projectName, 'node dist/index.js')).toContain(
      'Thanks for using TPG!'
    )
  })

  it('Should have a lint config without errors, warnings or notices', async () => {
    const output = await runIn(projectName, 'npx biome check src/ biome.json')

    expect(output).toContain('No fixes applied')
    expect(output).not.toMatch(/deprecated|schema version|migrate/i)
  })

  it('Should pass its own tests', async () => {
    await runIn(projectName, 'npm run test:ci')
    await runIn(projectName, 'npm run test:local')
  })

  it('Should run with the start and dev commands', async () => {
    const { nodemonConfig } = JSON.parse(
      readFileSync(join(__dirname, '..', projectName, 'package.json'), 'utf8')
    )

    expect(await runIn(projectName, 'npm run start')).toContain(
      'Thanks for using TPG!'
    )
    expect(await runIn(projectName, nodemonConfig.exec)).toContain(
      'Thanks for using TPG!'
    )
  })

  // tsc and ts-node must agree on the types of a package that ships different
  // ones for import and require, and both must resolve imports from src
  it('Should resolve bare and dual-package imports', async () => {
    const files = {
      'node_modules/dual/package.json': JSON.stringify({
        name: 'dual',
        version: '1.0.0',
        exports: {
          import: { types: './i.d.mts', default: './i.mjs' },
          require: { types: './i.d.cts', default: './i.cjs' }
        },
        main: './i.cjs',
        types: './i.d.cts'
      }),
      'node_modules/dual/i.d.cts': 'export declare const cjs: number',
      'node_modules/dual/i.cjs': 'exports.cjs = 1',
      'node_modules/dual/i.d.mts': 'export declare const esm: number',
      'node_modules/dual/i.mjs': 'export const esm = 1',
      'src/utils/two.ts': 'export const two = 2',
      'src/probe.ts': `import { cjs } from 'dual'
import { two } from 'utils/two'

console.log('sum', cjs + two)`
    }

    for (const [file, content] of Object.entries(files)) {
      const path = join(__dirname, '..', projectName, file)

      mkdirSync(join(path, '..'), { recursive: true })
      writeFileSync(path, content)
    }

    await runIn(projectName, 'npx tsc --noEmit')
    expect(await runIn(projectName, 'npx ts-node src/probe.ts')).toContain(
      'sum 3'
    )
  })

  it('Should send the TypeScript config to the Docker build', () => {
    expect(
      readFileSync(join(__dirname, '..', projectName, '.dockerignore'), 'utf8')
    ).not.toContain('tsconfig')
  })
}

describe('Testing the supported Node.js versions', () => {
  // Starts the CLI as if it ran on the given version, without answering prompts
  const startWith = version =>
    execAsync(
      `node -e "Object.defineProperty(process, 'version', { value: '${version}' }); require('./bin')" < /dev/null`,
      { cwd: join(__dirname, '..') }
    )

  it.each(['v18.20.8', 'v20.20.2', 'v22.11.0', 'v23.11.1', 'v25.9.0'])(
    'Should reject %s',
    async version => {
      await expect(startWith(version)).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining(
          `TPG requires Node.js 22.12+, 24 or 26+. Current version: ${version}`
        )
      })
    }
  )

  it.each(['v22.12.0', 'v24.0.0', 'v26.0.0', 'v27.0.0'])(
    'Should accept %s',
    async version => {
      const { stderr } = await startWith(version)

      expect(stderr).not.toContain('TPG requires Node.js')
    }
  )
})

describe('Testing TPG with Jest Framework', () => {
  let config
  let installErrors

  beforeAll(async () => {
    process.env.NODE_ENV = ''
    prompts.inject([
      'pnpm i',
      'Example-Jest',
      'This is a jest example',
      'AnthonyLzq',
      'sluzquinosa@uni.pe',
      '0.1.0',
      'mit',
      `${new Date().getFullYear()}`,
      true,
      'jest', // testFramework
      'src/index.ts'
    ])
    const errorSpy = vi.spyOn(console, 'error')
    config = await main()
    installErrors = errorSpy.mock.calls.flat().map(String)
    errorSpy.mockRestore()
  }, 240_000)

  afterAll(async () => {
    // Clean up the generated example folder
    await execAsync('rm -rf example-jest').catch(() => {}) // Ignore if doesn't exist
  })

  itShouldWorkOutOfTheBox('example-jest', () => installErrors)

  it('Should get a valid config with Jest', async () => {
    expect(config).toStrictEqual({
      manager: 'pnpm i',
      projectName: 'example-jest',
      projectDescription: 'This is a jest example',
      author: 'AnthonyLzq',
      email: 'sluzquinosa@uni.pe',
      version: '0.1.0',
      license: 'mit',
      licenseYear: `${new Date().getFullYear()}`,
      ghat: true,
      testFramework: 'jest',
      mainFile: 'src/index.ts'
    })
  })

  it('Should exists a correct folder structure', async () => {
    expect(existsSync(join(__dirname, '../example-jest'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.github'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.github/workflows'))).toBe(
      true
    )
    expect(
      existsSync(join(__dirname, '../example-jest/.github/workflows/lint.yml'))
    ).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-jest/.github/workflows/test.yml'))
    ).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/src'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/src/index.ts'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/test'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/test/index.test.ts'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/.dockerignore'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.biomeignore'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/biome.json'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.gitignore'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/CHANGELOG.md'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/Dockerfile'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/LICENSE'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/package.json'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/pnpm-lock.yaml'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/README.md'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/tsconfig.base.json'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/tsconfig.json'))).toBe(true)
  })

  it('Should use the current Node.js version in the workflows and Docker', () => {
    const major = process.versions.node.split('.')[0]
    const read = file =>
      readFileSync(join(__dirname, '../example-jest', file), 'utf8')

    expect(read('Dockerfile')).toContain(`FROM node:${major}-alpine`)
    expect(read('.github/workflows/lint.yml')).toContain(
      `node-version: ${major}.x`
    )
    expect(read('.github/workflows/test.yml')).toContain(
      `node-version: ${major}.x`
    )
  })

  it('Should generate Jest configuration correctly', async () => {
    // Should generate jest.config.ts, not vitest.config.ts
    expect(existsSync(join(__dirname, '../example-jest/jest.config.ts'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/vitest.config.ts'))).toBe(
      false
    )

    // Verify jest config content
    const jestConfig = readFileSync(
      join(__dirname, '../example-jest/jest.config.ts'),
      'utf8'
    )
    expect(jestConfig).toContain("import type { Config } from 'jest'")
    expect(jestConfig).toContain("preset: 'ts-jest'")
    expect(jestConfig).toContain("testEnvironment: 'node'")
  })

  it('Should generate correct Jest test file', async () => {
    const testFile = readFileSync(
      join(__dirname, '../example-jest/test/index.test.ts'),
      'utf8'
    )
    expect(testFile).toContain("describe('example-jest'")
    expect(testFile).toContain("jest.spyOn(console, 'log')")
    expect(testFile).toContain("require('../src')")
  })

  it('Should have a valid LICENSE file', async () => {
    const license = readFileSync(join(__dirname, '../example-jest/LICENSE'), 'utf8')

    expect(license).toMatch(/^MIT License\n/)
    expect(license).toContain(
      `Copyright (c) ${new Date().getFullYear()} AnthonyLzq`
    )
  })
})

describe('Testing TPG with Vitest Framework', () => {
  let vitestConfig
  let installErrors

  beforeAll(async () => {
    process.env.NODE_ENV = ''
    prompts.inject([
      'npm i',
      'Example-Vitest',
      'This is a vitest example',
      'AnthonyLzq',
      'sluzquinosa@uni.pe',
      '0.1.0',
      'mit',
      `${new Date().getFullYear()}`,
      false, // no ghat
      'vitest', // testFramework
      'src/index.ts'
    ])
    const errorSpy = vi.spyOn(console, 'error')
    vitestConfig = await main()
    installErrors = errorSpy.mock.calls.flat().map(String)
    errorSpy.mockRestore()
  }, 240_000)

  afterAll(async () => {
    // Clean up the generated example folder
    await execAsync('rm -rf example-vitest').catch(() => {}) // Ignore if doesn't exist
  })

  itShouldWorkOutOfTheBox('example-vitest', () => installErrors)

  it('Should get a valid config with Vitest', async () => {
    expect(vitestConfig).toStrictEqual({
      manager: 'npm i',
      projectName: 'example-vitest',
      projectDescription: 'This is a vitest example',
      author: 'AnthonyLzq',
      email: 'sluzquinosa@uni.pe',
      version: '0.1.0',
      license: 'mit',
      licenseYear: `${new Date().getFullYear()}`,
      ghat: false,
      testFramework: 'vitest',
      mainFile: 'src/index.ts'
    })
  })

  it('Should generate Vitest configuration correctly', async () => {
    // Should generate vitest.config.ts, not jest.config.ts
    expect(
      existsSync(join(__dirname, '../example-vitest/vitest.config.mts'))
    ).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-vitest/jest.config.ts'))
    ).toBe(false)

    // Verify vitest config content
    const vitestConfigContent = readFileSync(
      join(__dirname, '../example-vitest/vitest.config.mts'),
      'utf8'
    )
    expect(vitestConfigContent).toContain(
      "import { defineConfig } from 'vitest/config'"
    )
    expect(vitestConfigContent).toContain("environment: 'node'")
    expect(vitestConfigContent).toContain('testTimeout: 10_000')
  })

  it('Should generate correct Vitest test file', async () => {
    const testFile = readFileSync(
      join(__dirname, '../example-vitest/test/index.test.ts'),
      'utf8'
    )
    expect(testFile).toContain(
      "import { describe, expect, it, vi } from 'vitest'"
    )
    expect(testFile).toContain("vi.spyOn(console, 'log')")
    expect(testFile).toContain("await import('../src')")
  })

  it('Should have basic project structure', async () => {
    expect(existsSync(join(__dirname, '../example-vitest'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-vitest/src'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-vitest/test'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-vitest/package.json'))).toBe(
      true
    )
  })
})
