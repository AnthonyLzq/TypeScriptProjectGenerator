import { exec, spawn } from 'node:child_process'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { delimiter, join } from 'node:path'
import { promisify } from 'node:util'

import prompts from 'prompts'
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest'

const require = createRequire(import.meta.url)
const main = require('../lib')
const installation = require('../lib/src')
const ghat = require('../lib/src/functions/ghat')
const packageJson = require('../lib/src/functions/packageJson')
const pnpmWorkspace = require('../lib/src/functions/pnpmWorkspace')
const yarn = require('../lib/src/functions/yarn')
const { devPackages } = require('../lib/src/utils')
const execAsync = promisify(exec)

// Windows keeps the files of a process locked for a while after it ends
const remove = path =>
  rmSync(path, { recursive: true, force: true, maxRetries: 10 })

const isWindows = process.platform === 'win32'

// For the tests that replace a program with a shell script
const describeUnix = describe.skipIf(isWindows)

// To run a command inside a generated project, as its user would: without the
// variables this Vitest process sets for itself
const getOptions = projectName => ({
  cwd: join(__dirname, '..', projectName),
  env: Object.fromEntries(
    Object.entries(process.env).filter(
      ([key]) => !/^(VITEST|TEST$|NODE_ENV$|npm_)/.test(key)
    )
  )
})

// Rejects on a non-zero exit. To run a program of the project, use `npx -c`: in
// Windows, `npx` does not find the ones installed by pnpm and yarn
const runIn = async (projectName, command) => {
  const { stdout, stderr } = await execAsync(command, getOptions(projectName))

  return `${stdout}${stderr}`
}

// For the commands that never end: stops them once they print the text
const runUntil = async (projectName, command, text) => {
  const child = spawn(command, {
    ...getOptions(projectName),
    shell: true,
    detached: !isWindows
  })
  let output = ''

  for (const stream of [child.stdout, child.stderr])
    stream.on('data', data => {
      output += data
    })

  try {
    await vi.waitFor(() => expect(output).toContain(text), 60_000)
  } finally {
    // With the processes that it started
    if (isWindows) await execAsync(`taskkill /pid ${child.pid} /T /F`)
    else process.kill(-child.pid)
  }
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
    const output = await runIn(
      projectName,
      'npx -c "biome check src/ biome.json"'
    )

    expect(output).toContain('No fixes applied')
    expect(output).not.toMatch(/deprecated|schema version|migrate/i)
  })

  it('Should pass its own tests', async () => {
    await runIn(projectName, 'npm run test:ci')
    await runIn(projectName, 'npm run test:local')
  })

  it('Should run with the start and dev commands', async () => {
    expect(await runIn(projectName, 'npm run start')).toContain(
      'Thanks for using TPG!'
    )
    await runUntil(projectName, 'npm run dev', 'Thanks for using TPG!')
  })

  // tsc, tsx and the test framework must all understand the same code
  it('Should resolve imports from src and compile iterables', async () => {
    const isVitest = projectName.endsWith('vitest')
    const files = {
      // A package with different files for import and require
      'node_modules/dual/package.json': JSON.stringify({
        name: 'dual',
        version: '1.0.0',
        exports: {
          import: { types: './i.d.mts', default: './i.mjs' },
          require: { types: './i.d.cts', default: './i.cjs' }
        }
      }),
      'node_modules/dual/i.d.cts': 'export declare const format: string',
      'node_modules/dual/i.cjs': "exports.format = 'cjs'",
      'node_modules/dual/i.d.mts': 'export declare const format: string',
      'node_modules/dual/i.mjs': "export const format = 'esm'",
      'src/utils/two.ts': 'export const two = 2',
      'src/probe.ts': `import { format } from 'dual'
import { two } from 'utils/two'

export const sum = 1 + two

console.log('sum', format, sum)`,
      // TypeScript 5 and 6 read the Set as an array without downlevelIteration
      'src/iterable.ts': `export const [first, second] = new Set([1, 2])

console.log('iterable', first, second)`,
      'test/probe.test.ts': `${isVitest ? "import { expect, it } from 'vitest'" : ''}
import { first, second } from '../src/iterable'
import { sum } from '../src/probe'

it('resolves imports from src', () => {
  expect([first, second, sum]).toEqual([1, 2, 3])
})`
    }

    for (const [file, content] of Object.entries(files)) {
      const path = join(__dirname, '..', projectName, file)

      mkdirSync(join(path, '..'), { recursive: true })
      writeFileSync(path, content)
    }

    await runIn(projectName, 'npm run build')
    await runIn(projectName, 'npm run typecheck')
    await runIn(projectName, 'npm run test:ci')
    expect(await runIn(projectName, 'npx -c "tsx src/probe.ts"')).toContain(
      'sum cjs 3'
    )
    expect(await runIn(projectName, 'npx -c "tsx src/iterable.ts"')).toContain(
      'iterable 1 2'
    )
    expect(await runIn(projectName, 'node dist/iterable.js')).toContain(
      'iterable 1 2'
    )
  })

  it.each(['src', 'test'])('Should detect type errors in %s', async folder => {
    const path = join(__dirname, '..', projectName, folder, 'wrong.ts')

    writeFileSync(path, "export const wrong: number = 'text'")
    await expect(runIn(projectName, 'npm run typecheck')).rejects.toMatchObject(
      {
        stdout: expect.stringContaining('TS2322')
      }
    )
    rmSync(path)
  })

  it('Should be able to release a version', async () => {
    // With --git-dir, so it can only use the repository of the new project
    await runIn(
      projectName,
      'git --git-dir=.git -c user.name=tpg -c user.email=tpg@example.com -c commit.gpgsign=false commit --allow-empty -m "feat: first version"'
    )
    expect(
      await runIn(projectName, 'npm run release -- --dry-run --first-release')
    ).toContain('0.1.0')
  })

  it('Should send the TypeScript config to the Docker build', () => {
    expect(
      readFileSync(join(__dirname, '..', projectName, '.dockerignore'), 'utf8')
    ).not.toContain('tsconfig')
  })
}

describe('Testing the supported Node.js versions', () => {
  // Starts the CLI as if it ran on the given version, without answering prompts
  const startWith = version => {
    const result = execAsync(
      `node -e "Object.defineProperty(process, 'version', { value: '${version}' }); require('./bin')"`,
      { cwd: join(__dirname, '..') }
    )

    result.child.stdin.end()

    return result
  }

  it.each(['v20.20.2', 'v22.24.0', 'v23.11.1', 'v24.10.0', 'v25.9.0'])(
    'Should reject %s',
    async version => {
      await expect(startWith(version)).rejects.toMatchObject({
        code: 1,
        stderr: expect.stringContaining(
          `TPG requires Node.js 24.11+ or 26+. Current version: ${version}`
        )
      })
    }
  )

  it.each(['v24.11.0', 'v26.0.0', 'v27.0.0'])(
    'Should accept %s',
    async version => {
      const { stderr } = await startWith(version)

      expect(stderr).not.toContain('TPG requires Node.js')
    }
  )
})

describe('Testing the release of this repository', () => {
  const parent = mkdtempSync(join(tmpdir(), 'tpg-release-'))

  afterAll(() => remove(parent))

  // np changes the version and creates the commit and the tag, so it fails if
  // commit-and-tag-version does it too. That happened in the folders with a dot in
  // their name when its configuration was in package.json, which was ignored
  it('Should only write the changelog in a folder with a dot', async () => {
    const cwd = join(parent, 'tpg-8.0.0')
    const cli = join(
      __dirname,
      '../node_modules/commit-and-tag-version/bin/cli.js'
    )

    mkdirSync(cwd)
    for (const file of ['package.json', '.versionrc.json'])
      cpSync(join(__dirname, '..', file), join(cwd, file))
    await execAsync('git init', { cwd })
    await execAsync(
      'git -c user.name=tpg -c user.email=tpg@example.com -c commit.gpgsign=false commit --allow-empty -m "feat: first version"',
      { cwd }
    )

    const { stdout } = await execAsync(`node "${cli}" --dry-run`, { cwd })

    expect(stdout).toContain('outputting changes to CHANGELOG.md')
    expect(stdout).not.toMatch(/bumping version|committing|tagging/)
  })
})

describe('Testing a project whose folder already exists', () => {
  const projectName = 'example-existing'
  const root = join(__dirname, '..', projectName)

  beforeEach(() => remove(root))
  afterAll(() => remove(root))

  it('Should not write anything', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    mkdirSync(root)
    writeFileSync(join(root, 'README.md'), 'mine')
    await installation({
      author: 'AnthonyLzq',
      email: 'sluzquinosa@uni.pe',
      license: 'mit',
      licenseYear: '2027',
      projectName,
      mainFile: 'src/index.ts',
      manager: 'npm i',
      projectDescription: 'This is an example',
      version: '0.1.0',
      ghat: true,
      testFramework: 'vitest'
    })

    const [[error]] = errorSpy.mock.calls

    errorSpy.mockRestore()
    expect(error.code).toBe('EEXIST')
    expect(readdirSync(root)).toStrictEqual(['README.md'])
    expect(readFileSync(join(root, 'README.md'), 'utf8')).toBe('mine')
  })
})

describe('Testing the versions of the generated dependencies', () => {
  const readTemplate = file =>
    JSON.parse(readFileSync(join(__dirname, '../lib/template', file), 'utf8'))
  const installed = [...new Set(Object.values(devPackages).flat())].map(
    argument => {
      const [, name, version] = argument.match(/^(.+)@(.+)$/)

      return { argument, name, version }
    }
  )

  it('Should all come from the manifest that Dependabot reads', () => {
    const { dependencies } = readTemplate('package.json')
    const lock = readTemplate('package-lock.json')

    expect(installed.map(({ name }) => name).sort()).toStrictEqual(
      Object.keys(dependencies).sort()
    )
    expect(lock.packages[''].dependencies).toStrictEqual(dependencies)
  })

  // GitHub dismisses some alerts of development dependencies without notifying
  it('Should not be development dependencies in the manifest', () => {
    const { packages } = readTemplate('package-lock.json')

    expect(
      Object.keys(packages).filter(
        name => packages[name].dev || packages[name].devOptional
      )
    ).toStrictEqual([])
  })

  it.each(installed)(
    'Should install $argument, the line of the version in the lockfile',
    ({ name, version }) => {
      const { packages } = readTemplate('package-lock.json')

      // cmd.exe treats `^` as an escape, so only numbers are allowed
      // and every minor of a 0.x version can have breaking changes
      expect(version).toMatch(/^([1-9]\d*|\d+\.\d+)$/)
      expect(packages[`node_modules/${name}`].version).toMatch(
        new RegExp(`^${version.replace('.', '\\.')}\\.`)
      )
    }
  )

  // If it fails, Jest requires other versions. Remove from lib/template the
  // overrides it lists or, if the new versions are vulnerable, update their range
  it('Should only override the versions that Jest requires', () => {
    const { overrides } = readTemplate('package.json')
    const { packages } = readTemplate('package-lock.json')
    const entries = Object.entries(overrides).flatMap(([parent, versions]) =>
      Object.keys(versions).map(key => ({ parent, key }))
    )

    expect(entries).not.toHaveLength(0)
    expect(
      entries.filter(
        ({ parent, key }) =>
          !Object.entries(packages).some(
            ([path, { dependencies = {} }]) =>
              path.endsWith(`node_modules/${parent}`) &&
              Object.entries(dependencies).some(
                ([name, range]) => key === `${name}@${range}`
              )
          )
      )
    ).toStrictEqual([])
  })

  it('Should be published with the package', async () => {
    const { stdout } = await execAsync('npm pack --dry-run 2>&1', {
      cwd: join(__dirname, '..')
    })

    expect(stdout).toContain('lib/template/package.json')
    expect(stdout).not.toContain('package-lock.json')
  })
})

describe('Testing the versions forced in the Jest projects', () => {
  const projectName = 'example-overrides'
  const root = join(__dirname, '..', projectName)
  const generate = async (manager, testFramework) => {
    await packageJson({
      author: 'AnthonyLzq <sluzquinosa@uni.pe>',
      projectName,
      projectDescription: 'This is an example',
      version: '0.1.0',
      license: 'mit',
      mainFile: 'src/index.ts',
      manager,
      testFramework
    })

    return JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
  }

  beforeEach(() => {
    remove(root)
    mkdirSync(root)
  })
  afterAll(() => remove(root))

  it.each([
    {
      manager: 'npm i',
      field: 'overrides',
      expected: {
        '@jest/reporters': { 'glob@^13.0.6': '^15.0.14' },
        'jest-config': { 'glob@^13.0.6': '^15.0.14' },
        'jest-runtime': { 'glob@^13.0.6': '^15.0.14' },
        'test-exclude': {
          'glob@^10.4.1': '^15.0.14',
          'minimatch@^10.2.2': '^11.0.8'
        }
      }
    },
    {
      manager: 'yarn add',
      field: 'resolutions',
      expected: {
        '@jest/reporters/glob@npm:^13.0.6': '^15.0.14',
        'jest-config/glob@npm:^13.0.6': '^15.0.14',
        'jest-runtime/glob@npm:^13.0.6': '^15.0.14',
        'test-exclude/glob@npm:^10.4.1': '^15.0.14',
        'test-exclude/minimatch@npm:^10.2.2': '^11.0.8'
      }
    }
  ])('Should be in $field with $manager', async args => {
    const project = await generate(args.manager, 'jest')

    expect(project[args.field]).toStrictEqual(args.expected)
    // The rest of the file must not change
    const other = await generate(args.manager, 'vitest')

    delete project[args.field]
    expect({ ...project, scripts: other.scripts }).toStrictEqual(other)
  })

  it.each(['npm i', 'yarn add', 'pnpm i'])(
    'Should not exist in the Vitest projects with %s',
    async manager => {
      const project = await generate(manager, 'vitest')

      expect(project).not.toHaveProperty('overrides')
      expect(project).not.toHaveProperty('resolutions')
    }
  )
})

// Each user updates Jest when they want, but the forced versions do not change
describe('Testing the versions forced when Jest is updated', () => {
  const projectName = 'example-future'
  const root = join(__dirname, '..', projectName)

  // A jest-config that only has the given dependency
  const installWith = async (manager, range) => {
    const yarn = `npx --yes ${devPackages.yarn}`

    remove(root)
    mkdirSync(join(root, 'package'), { recursive: true })
    writeFileSync(
      join(root, 'package/package.json'),
      JSON.stringify({
        name: 'jest-config',
        version: '99.0.0',
        dependencies: { glob: range }
      })
    )
    await runIn(projectName, 'npm pack ./package')
    await packageJson({
      author: 'AnthonyLzq <sluzquinosa@uni.pe>',
      projectName,
      projectDescription: 'This is an example',
      version: '0.1.0',
      license: 'mit',
      mainFile: 'src/index.ts',
      manager,
      testFramework: 'jest'
    })
    await pnpmWorkspace(projectName, manager, 'jest')
    writeFileSync(join(root, '.yarnrc.yml'), 'nodeLinker: node-modules\n')
    writeFileSync(join(root, 'yarn.lock'), '')
    await runIn(
      projectName,
      `${manager.replace('yarn', yarn)} -D "jest-config@file:./jest-config-99.0.0.tgz"`
    )

    // In a new process, because Node.js caches the files of the previous one
    const version = await runIn(
      projectName,
      `node -p "require('module').createRequire(fs.realpathSync('node_modules/jest-config/package.json'))('glob/package.json').version"`
    )

    return version.split('.')[0]
  }

  afterAll(() => remove(root))

  it.each(['npm i', 'yarn add', 'pnpm i'])(
    'Should replace the vulnerable version, but not others, with %s',
    async manager => {
      expect(await installWith(manager, '^13.0.6')).toBe('15')
      // It stands for a version newer than the fixed one
      expect(await installWith(manager, '^11.0.0')).toBe('11')
    }
  )
})

describe('Testing the generated GitHub workflows', () => {
  const projectName = 'example-ghat'
  const removeProject = () => remove(join(__dirname, '..', projectName))

  beforeEach(removeProject)
  afterAll(removeProject)

  // The single-line commands of a workflow, in order
  const getCommands = workflow =>
    [...workflow.matchAll(/^ +run: (?!\|)(.+)$/gm)].map(
      ([, command]) => command
    )

  it.each([
    {
      manager: 'npm i',
      setup: [],
      install: 'npm ci',
      lockfile: 'package-lock.json',
      run: 'npm run'
    },
    {
      manager: 'yarn add',
      setup: [],
      install: 'yarn install --immutable',
      lockfile: 'yarn.lock',
      run: 'yarn'
    },
    {
      manager: 'pnpm i',
      // The runners do not include pnpm
      setup: [expect.stringMatching(/^npm install -g pnpm@\d+$/)],
      install: 'pnpm i --frozen-lockfile',
      lockfile: 'pnpm-lock.yaml',
      run: 'pnpm run'
    }
  ])(
    'Should be able to run with $manager',
    async ({ manager, setup, install, lockfile, run }) => {
      mkdirSync(join(__dirname, '..', projectName))
      await ghat(projectName, manager)

      const [lint, test] = ['lint', 'test'].map(name =>
        readFileSync(
          join(__dirname, '..', projectName, `.github/workflows/${name}.yml`),
          'utf8'
        )
      )
      const prepare = [...setup, install, `git checkout -- ${lockfile}`]

      expect(getCommands(lint)).toStrictEqual([...prepare, `${run} lint`])
      expect(getCommands(test)).toStrictEqual([
        ...prepare,
        `${run} typecheck`,
        `${run} test:ci`
      ])

      // Only what the linter fixes can be committed to the user's repository
      expect(lint).toContain('git status --porcelain src/')
      expect(lint).toContain("file_pattern: 'src/'")

      // A job can only need other jobs of its own file, and each has just one
      expect(lint + test).not.toContain('needs:')
    }
  )
})

describeUnix('Testing the pnpm version of the workflows and Docker', () => {
  const projectName = 'example-pnpm'
  const root = join(__dirname, '..', projectName)
  const bin = mkdtempSync(join(tmpdir(), 'tpg-pnpm-'))

  // Generates a project with only the system commands and the given pnpm
  const generate = async (pnpm, testFramework = 'vitest') => {
    rmSync(join(bin, 'pnpm'), { force: true })
    if (pnpm) writeFileSync(join(bin, 'pnpm'), pnpm, { mode: 0o755 })

    vi.stubEnv('PATH', `${bin}:/usr/bin:/bin`)
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    await installation({
      author: 'AnthonyLzq',
      email: 'sluzquinosa@uni.pe',
      license: 'mit',
      licenseYear: '2027',
      projectName,
      mainFile: 'src/index.ts',
      manager: 'pnpm i',
      projectDescription: 'This is a pnpm example',
      version: '0.1.0',
      ghat: true,
      testFramework
    })

    const errors = errorSpy.mock.calls.flat().map(String)

    errorSpy.mockRestore()
    vi.unstubAllEnvs()

    return errors
  }

  const getInstalledPnpm = () =>
    [
      'Dockerfile',
      '.github/workflows/lint.yml',
      '.github/workflows/test.yml'
    ].map(
      file =>
        readFileSync(join(root, file), 'utf8').match(/npm install -g (\S+)/)[1]
    )

  beforeEach(() => remove(root))
  afterAll(() => {
    remove(root)
    remove(bin)
  })

  it.each([
    { major: 8, hasWorkspace: false },
    { major: 10, hasWorkspace: false },
    { major: 11, hasWorkspace: true }
  ])(
    'Should be $major if it runs inside the new project',
    async ({ major, hasWorkspace }) => {
      // As pnpm 9 and 10 do when tpg runs inside a repository that uses yarn: they
      // fail unless the closest package.json is the one of the new project
      const errors = await generate(`#!/bin/sh
[ -f package.json ] && grep -q '"name": "${projectName}"' package.json || {
  echo 'This project is configured to use yarn' >&2
  exit 1
}
[ "$1" = --version ] && echo 'WARN a notice' && echo ${major}.34.11
exit 0
`)

      expect(errors).toStrictEqual([])
      expect(getInstalledPnpm()).toStrictEqual(Array(3).fill(`pnpm@${major}`))
      // Older versions reject this file without a list of packages
      expect(existsSync(join(root, 'pnpm-workspace.yaml'))).toBe(hasWorkspace)
    }
  )

  // pnpm 11 and newer ignore the resolutions of package.json
  it.each([
    { major: 8, file: 'package.json' },
    { major: 10, file: 'package.json' },
    { major: 11, file: 'pnpm-workspace.yaml' }
  ])(
    'Should read from $file the versions forced for Jest if it is $major',
    async ({ major, file }) => {
      await generate(`#!/bin/sh\necho ${major}.0.0`, 'jest')

      const { resolutions } = JSON.parse(
        readFileSync(join(root, 'package.json'), 'utf8')
      )

      expect(resolutions).toStrictEqual(
        file === 'package.json'
          ? {
              '@jest/reporters>glob@^13.0.6': '^15.0.14',
              'jest-config>glob@^13.0.6': '^15.0.14',
              'jest-runtime>glob@^13.0.6': '^15.0.14',
              'test-exclude>glob@^10.4.1': '^15.0.14',
              'test-exclude>minimatch@^10.2.2': '^11.0.8'
            }
          : undefined
      )

      if (file !== 'package.json')
        expect(readFileSync(join(root, file), 'utf8')).toMatch(
          /^overrides:\n {2}'@jest\/reporters>glob@\^13\.0\.6': \^15\.0\.14\n(.+\n)+ {2}'test-exclude>minimatch@\^10\.2\.2': \^11\.0\.8$/m
        )
    }
  )

  it('Should be the latest one when pnpm is not installed', async () => {
    const errors = await generate()

    // The installation fails, but the project is still generated
    expect(errors).toHaveLength(1)
    expect(errors[0]).toContain('pnpm')
    expect(getInstalledPnpm()).toStrictEqual(['pnpm', 'pnpm', 'pnpm'])
    expect(existsSync(join(root, '.dockerignore'))).toBe(true)
    expect(existsSync(join(root, 'pnpm-workspace.yaml'))).toBe(true)
  })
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
    remove(join(__dirname, '../example-jest'))
  })

  itShouldWorkOutOfTheBox('example-jest', () => installErrors)

  it('Should install the versions forced in lib/template', () => {
    const { packages } = require('../lib/template/package-lock.json')
    const lock = readFileSync(
      join(__dirname, '../example-jest/pnpm-lock.yaml'),
      'utf8'
    )
    const getMajors = name => [
      ...new Set(
        [...lock.matchAll(new RegExp(`^  ${name}@(\\d+)`, 'gm'))].map(
          ([, major]) => major
        )
      )
    ]

    expect(getMajors('glob')).toStrictEqual([
      packages['node_modules/glob'].version.split('.')[0]
    ])
    // The 3 is the one of commit-and-tag-version, which is not vulnerable
    expect(getMajors('minimatch').sort()).toStrictEqual(['11', '3'])
  })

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
    expect(
      existsSync(join(__dirname, '../example-jest/.github/workflows'))
    ).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-jest/.github/workflows/lint.yml'))
    ).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-jest/.github/workflows/test.yml'))
    ).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/src'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/src/index.ts'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/test'))).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-jest/test/index.test.ts'))
    ).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.dockerignore'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/.biomeignore'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/biome.json'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/.gitignore'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/CHANGELOG.md'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/Dockerfile'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/LICENSE'))).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/package.json'))).toBe(
      true
    )
    expect(existsSync(join(__dirname, '../example-jest/pnpm-lock.yaml'))).toBe(
      true
    )
    expect(
      existsSync(join(__dirname, '../example-jest/pnpm-workspace.yaml'))
    ).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/README.md'))).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-jest/tsconfig.base.json'))
    ).toBe(true)
    expect(existsSync(join(__dirname, '../example-jest/tsconfig.json'))).toBe(
      true
    )
  })

  it('Should use the same Node.js version everywhere', () => {
    const read = file =>
      readFileSync(join(__dirname, '../example-jest', file), 'utf8')
    const { devDependencies } = JSON.parse(read('package.json'))
    const [, major] = devDependencies['@types/node'].match(/(\d+)/)

    // Not the one that runs the tests, which changes in the CI
    expect(major).toBe('26')
    expect(read('Dockerfile')).toContain(`FROM node:${major}-alpine`)
    // Same major that wrote the lockfile
    expect(read('Dockerfile')).toMatch(/^RUN npm install -g pnpm@\d+$/m)
    // The approvals of pnpm-workspace.yaml are needed to install
    expect(read('Dockerfile')).toContain('COPY package*.json pnpm-*.yaml ./')
    expect(read('.github/workflows/lint.yml')).toContain(
      `node-version: ${major}.x`
    )
    expect(read('.github/workflows/test.yml')).toContain(
      `node-version: ${major}.x`
    )
  })

  it('Should generate Jest configuration correctly', async () => {
    // Should generate jest.config.js, not vitest.config.mts
    expect(existsSync(join(__dirname, '../example-jest/jest.config.js'))).toBe(
      true
    )
    expect(
      existsSync(join(__dirname, '../example-jest/vitest.config.mts'))
    ).toBe(false)

    // Verify jest config content
    const jestConfig = readFileSync(
      join(__dirname, '../example-jest/jest.config.js'),
      'utf8'
    )
    expect(jestConfig).toContain("@type {import('jest').Config}")
    expect(jestConfig).toContain("require.resolve('babel-jest')")
    expect(jestConfig).toContain("testEnvironment: 'node'")
  })

  it('Should support mocks, decorators and TypeScript syntax in Jest', async () => {
    const files = {
      'src/clock.ts':
        'export const now = () => 100\nexport function later() { return 200 }',
      'src/decorated.ts': `const log = (_target: unknown, _context: ClassMethodDecoratorContext) => {}

export class Service {
  @log
  run() {
    return 1
  }
}`,
      // Jest mixes two versions of Babel if it loads its own babel-jest
      'src/syntax.ts': `export enum Color {
  Red = 'red'
}

export class Box {
  declare ghost: string
  #secret = 1

  constructor(public value: number) {}

  #hidden() {
    return this.#secret
  }

  sum() {
    return this.value + this.#hidden()
  }
}`,
      'test/syntax.test.ts': `import { Box, Color } from '../src/syntax'

it('supports TypeScript syntax', () => {
  expect([Color.Red, new Box(1).sum()]).toEqual(['red', 2])
  expect(new Box(1)).not.toHaveProperty('ghost')
})`,
      'test/spy.test.ts': `import * as clock from '../src/clock'
import { Service } from '../src/decorated'

it('spies named exports', () => {
  jest.spyOn(clock, 'now').mockReturnValue(1)
  jest.spyOn(clock, 'later').mockReturnValue(2)
  expect([clock.now(), clock.later(), new Service().run()]).toEqual([1, 2, 1])
})`,
      'test/mock.test.ts': `import { expect, it, jest } from '@jest/globals'
import { now } from '../src/clock'

jest.mock('../src/clock', () => ({ now: () => 50 }))

it('hoists the mocks', () => expect(now()).toBe(50))`
    }

    for (const [file, content] of Object.entries(files))
      writeFileSync(join(__dirname, '../example-jest', file), content)

    await runIn('example-jest', 'npm run test:ci -- --coverage')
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

  // rimraf 3 needs glob 7, whose API is not the one of the version forced for Jest
  it('Should allow other versions of glob in the rest of the project', async () => {
    const out = join(__dirname, '../example-jest/out')

    mkdirSync(out)
    writeFileSync(join(out, 'file.txt'), '')
    await runIn('example-jest', 'pnpm add -D rimraf@3')
    await runIn('example-jest', 'pnpm exec rimraf "out/*"')
    expect(readdirSync(out)).toStrictEqual([])
  })

  it('Should have a valid LICENSE file', async () => {
    const license = readFileSync(
      join(__dirname, '../example-jest/LICENSE'),
      'utf8'
    )

    expect(license).toMatch(/^MIT License\n/)
    expect(license).toContain(
      `Copyright (c) ${new Date().getFullYear()} AnthonyLzq`
    )
  })
})

describe('Testing TPG with yarn', () => {
  const projectName = 'example-yarn'
  const root = join(__dirname, '..', projectName)
  const bin = mkdtempSync(join(tmpdir(), 'tpg-yarn-'))
  const read = file => readFileSync(join(root, file), 'utf8')
  let installErrors

  // The only yarn of the system is the 1, which is the one that most users have
  beforeAll(async () => {
    remove(root)
    await execAsync(`npm i --prefix "${bin}" yarn@1`)
    vi.stubEnv(
      'PATH',
      `${join(bin, 'node_modules/.bin')}${delimiter}${process.env.PATH}`
    )
    const errorSpy = vi.spyOn(console, 'error')

    await installation({
      author: 'AnthonyLzq',
      email: 'sluzquinosa@uni.pe',
      license: 'mit',
      licenseYear: '2027',
      projectName,
      mainFile: 'src/index.ts',
      manager: 'yarn add',
      projectDescription: 'This is a yarn example',
      version: '0.1.0',
      ghat: true,
      testFramework: 'jest'
    })
    installErrors = errorSpy.mock.calls.flat().map(String)
    errorSpy.mockRestore()
  }, 240_000)

  afterAll(() => {
    vi.unstubAllEnvs()
    remove(root)
    remove(bin)
  })

  itShouldWorkOutOfTheBox(projectName, () => installErrors)

  it('Should use the yarn of lib/template, not the one of the system', async () => {
    const { packages } = require('../lib/template/package-lock.json')
    const [major] =
      packages['node_modules/@yarnpkg/cli-dist'].version.split('.')

    expect(await runIn(projectName, 'yarn --version')).toMatch(
      new RegExp(`^${major}\\.`)
    )
  })

  it('Should install and build with the commands of the CI and Docker', async () => {
    await runIn(projectName, 'yarn install --immutable')
    await runIn(projectName, 'yarn build')
  })

  // Without that file, the project would use the yarn of the system
  it('Should only commit the files of yarn that every machine needs', async () => {
    const files = await runIn(
      projectName,
      'git --git-dir=.git status --porcelain --untracked-files=all'
    )

    expect(existsSync(join(root, '.yarn/install-state.gz'))).toBe(true)
    expect(files.match(/\.yarn.*/g)).toStrictEqual([
      expect.stringMatching(/^\.yarn\/releases\/yarn-.+\.cjs$/),
      '.yarnrc.yml'
    ])
  })

  it('Should send yarn to the Docker build', () => {
    const dockerfile = read('Dockerfile')

    // The images do not ship yarn since node:26
    expect(dockerfile).toMatch(/^RUN npm install -g @yarnpkg\/cli-dist@\d+$/m)
    expect(dockerfile).toContain('COPY package*.json yarn.lock .yarnrc.yml ./')
    expect(dockerfile).toContain('COPY .yarn/releases ./.yarn/releases')
    expect(dockerfile).toContain('RUN yarn install --immutable')
    expect(read('.dockerignore')).not.toMatch(/^\.yarn(\/releases|\/?\*?)?$/m)
  })

  it('Should install the versions forced in lib/template', () => {
    const { overrides } = require('../lib/template/package.json')
    const lock = read('yarn.lock')

    for (const [key, version] of Object.entries(overrides['test-exclude']))
      expect(lock).toContain(`${key.split('@')[0]}@npm:${version}`)
    // The ones that Jest requires
    expect(lock).not.toMatch(/^"(glob@npm:\^1[0-4]|minimatch@npm:\^10)/m)
  })
})

describe('Testing TPG with yarn inside a project that uses another one', () => {
  const parent = join(__dirname, '../example-parent')
  const removeParent = () => remove(parent)

  beforeEach(removeParent)
  afterAll(removeParent)

  it('Should not run the yarn of the parent', async () => {
    const projectName = 'example-parent/child'
    const { version } = require('../lib/template/package-lock.json').packages[
      'node_modules/@yarnpkg/cli-dist'
    ]
    const [major] = version.split('.')

    mkdirSync(join(parent, 'child'), { recursive: true })
    writeFileSync(join(parent, 'fake.cjs'), 'process.exit(7)')
    writeFileSync(join(parent, '.yarnrc.yml'), 'yarnPath: fake.cjs')
    writeFileSync(join(parent, 'package.json'), '{ "workspaces": ["*"] }')
    writeFileSync(join(parent, 'child/package.json'), '{ "name": "child" }')
    await yarn(projectName, 'yarn add')

    const [release] = readdirSync(join(parent, 'child/.yarn/releases'))

    expect(
      await runIn(projectName, `node .yarn/releases/${release} --version`)
    ).toMatch(new RegExp(`^${major}\\.`))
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
    remove(join(__dirname, '../example-vitest'))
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
    // Should generate vitest.config.mts, not jest.config.js
    expect(
      existsSync(join(__dirname, '../example-vitest/vitest.config.mts'))
    ).toBe(true)
    expect(
      existsSync(join(__dirname, '../example-vitest/jest.config.js'))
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
