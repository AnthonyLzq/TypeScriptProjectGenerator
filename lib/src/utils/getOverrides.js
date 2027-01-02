const { overrides } = require('../../template/package.json')
const getPnpmPackage = require('./getPnpmPackage')

// From `{ parent: { name: version } }` to `{ [key]: version }`
const flatten = getKey =>
  Object.fromEntries(
    Object.entries(overrides).flatMap(([parent, versions]) =>
      Object.entries(versions).map(([name, version]) => [
        getKey(parent, name),
        version
      ])
    )
  )

/**
 * Fixed versions of vulnerable packages, for the ones that Jest requires with a
 * range that has no fix. They live in lib/template, in the syntax of npm, and a
 * test fails when they are not needed anymore. Each one is limited to a package
 * of Jest, because the rest of the project may need other versions.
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
        resolutions: flatten((parent, name) => `**/${parent}/${name}`)
      }
    }

  const resolutions = flatten((parent, name) => `${parent}>${name}`)
  const [, major] = (await getPnpmPackage(projectName)).split('@')

  return major < 11
    ? { ...none, packageJson: { resolutions } }
    : { ...none, pnpmWorkspace: resolutions }
}
