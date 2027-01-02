const { mkdir, writeFile } = require('node:fs/promises')
const { dirname } = require('node:path')

/**
 * Writes a file, and creates its folder if it does not exist. It does not use
 * the commands of the system because they are different in Windows.
 *
 * @param {String} filename
 * @param {String} data
 * @returns {Promise<void>}
 */
module.exports = async (filename, data) => {
  await mkdir(dirname(filename), { recursive: true })
  await writeFile(filename, data)
}
