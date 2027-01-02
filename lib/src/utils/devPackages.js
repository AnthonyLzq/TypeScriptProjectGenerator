const { dependencies } = require('../../template/package.json')

/**
 * Packages used by the generated project. Their versions live in
 * lib/template, a manifest with a lockfile, because that is what Dependabot can
 * read to report vulnerabilities and propose updates. After editing it by hand,
 * run `npm i --package-lock-only` in that folder.
 *
 * They are `dependencies` there, although the generated project installs them as
 * development ones, because GitHub dismisses some alerts of the latter without
 * notifying them.
 *
 * Majors are pinned because a new one can break the generated configuration. A
 * package with an install script must be added to functions/pnpmWorkspace.js.
 *
 * vite is a peer dependency of vitest, which yarn does not install by itself. And
 * yarn is not installed as a dependency, see functions/yarn.js.
 */
const packages = {
  common: [
    '@biomejs/biome',
    '@types/node',
    'commit-and-tag-version',
    'dotenv',
    'nodemon',
    'tsx',
    'typescript'
  ],
  jest: [
    'jest',
    '@babel/core',
    '@babel/plugin-proposal-decorators',
    '@babel/preset-env',
    '@babel/preset-typescript',
    '@types/jest',
    'babel-jest'
  ],
  vitest: ['vitest', 'vite'],
  yarn: ['@yarnpkg/cli-dist']
}

// `^1.2.3` becomes `name@1`, and `~1.2.3` and `^0.2.3` become `name@1.2` and
// `name@0.2`. They install the same versions, and cmd.exe treats `^` as an escape
const toArgument = name => {
  const [, operator, major, minor] = dependencies[name].match(
    /^([\^~])(\d+)\.(\d+)\.\d+$/
  )
  const isMajorStable = operator === '^' && major !== '0'

  return `${name}@${isMajorStable ? major : `${major}.${minor}`}`
}

module.exports = {
  common: packages.common.map(toArgument),
  jest: packages.jest.map(toArgument),
  vitest: packages.vitest.map(toArgument),
  yarn: packages.yarn.map(toArgument)
}
