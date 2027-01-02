const writeFile = require('../utils/writeFile')

/**
 * @param {String} projectName
 */
module.exports = async projectName => {
  await writeFile(`${projectName}/.env`, '')
  await writeFile(
    `${projectName}/src/index.ts`,
    `const main = () => {
  console.log('Thanks for using TPG!')
}

main()

export default main
`
  )
}
