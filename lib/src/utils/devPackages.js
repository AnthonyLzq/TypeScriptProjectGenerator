const { dependencies } = require('../../template/package.json')

/**
 * Packages installed in the generated project. Their versions live in
 * lib/template, a manifest with a lockfile, because that is what Dependabot can
 * read to report vulnerabilities and propose updates. After editing it by hand,
 * run `npm i --package-lock-only` in that folder.
 *
 * They are `dependencies` there, although the generated project installs them as
 * development ones, because GitHub dismisses some alerts of the latter without
 * notifying them.
 *
 * Majors are pinned because a new one can break the generated configuration.
 * These ones are also excluded in .github/dependabot.yml:
 *
 * - jest: v30.5 added @parcel/watcher, whose build script makes pnpm >= 11 fail
 *   the installation until the user approves or denies it.
 * - typescript: ts-node and ts-jest need the compiler API removed in v7.
 *
 * vite is a peer dependency of vitest, which yarn v1 does not install by itself.
 */
const packages = {
  common: [
    '@biomejs/biome',
    '@types/node',
    'dotenv',
    'nodemon',
    'ts-node',
    'tsconfig-paths',
    'typescript'
  ],
  jest: ['jest', 'ts-jest', '@types/jest'],
  vitest: ['vitest', 'vite']
}

// `^1.2.3` becomes `name@1` and `~1.2.3` becomes `name@1.2`, which install the
// same versions, since cmd.exe treats `^` as an escape
const toArgument = name => {
  const [, operator, major, minor] = dependencies[name].match(
    /^([\^~])(\d+)\.(\d+)\.\d+$/
  )

  return `${name}@${operator === '^' ? major : `${major}.${minor}`}`
}

module.exports = {
  common: packages.common.map(toArgument),
  jest: packages.jest.map(toArgument),
  vitest: packages.vitest.map(toArgument)
}
