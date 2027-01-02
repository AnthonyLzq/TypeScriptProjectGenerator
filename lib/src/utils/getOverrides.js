const { overrides } = require('../../template/package.json')
const getPnpmPackage = require('./getPnpmPackage')

// From `{ parent: { 'name@range': version } }` to `{ [key]: version }`
const flatten = getKey =>
  Object.fromEntries(
    Object.entries(overrides).flatMap(([parent, versions]) =>
      Object.entries(versions).map(([dependency, version]) => [
        getKey(parent, dependency),
        version
      ])
    )
  )

/**
 * Fixed versions of vulnerable packages, for the ones that Jest requires with a
 * range that has no fix. They live in lib/template, in the syntax of npm, and a
 * test fails when Jest requires other ranges. Each one is limited to:
 * - a package of Jest, because the rest of the project may need other versions
 * - the vulnerable range, so it has no effect once Jest does not accept it. If
 *   not, updating Jest in a project could install a version older than required.
 *   npm and pnpm replace any range that overlaps with it, yarn only the same one
 *
 * @param {String} projectName
 * @param {'yarn add'|'npm i'|'pnpm i'} manager
 * @param {'jest'|'vitest'} testFramework
 * @returns {Promise<{ packageJson: Object, pnpmWorkspace: Object }>} what to add
 * to each file. Since v11, pnpm ignores the ones of package.json
 */
module.exports = async (projectName, manager, testFramework) => {
  const none = { packageJson: {}, pnpmWorkspace: {} }

  if (testFramework === 'vitest') return none

  if (manager.startsWith('npm')) return { ...none, packageJson: { overrides } }

  if (manager.startsWith('yarn'))
    return {
      ...none,
      packageJson: {
        // `name@range` is `name@npm:range` in yarn
        resolutions: flatten(
          (parent, dependency) =>
            `${parent}/${dependency.replace(/(.)@/, '$1@npm:')}`
        )
      }
    }

  const resolutions = flatten((parent, dependency) => `${parent}>${dependency}`)
  const [, major] = (await getPnpmPackage(projectName)).split('@')

  return major < 11
    ? { ...none, packageJson: { resolutions } }
    : { ...none, pnpmWorkspace: resolutions }
}
