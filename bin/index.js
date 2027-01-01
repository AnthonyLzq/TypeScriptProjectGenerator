#!/usr/bin/env node

// Check Node.js version before proceeding
const nodeVersion = process.version
const [major, minor] = nodeVersion.slice(1).split('.').map(Number)

// Keep in sync with "engines" in package.json: LTS lines still maintained
if (!((major === 22 && minor >= 12) || major === 24 || major >= 26)) {
  console.error(`❌ TPG requires Node.js 22.12+, 24 or 26+. Current version: ${nodeVersion}`)
  console.error('Please upgrade Node.js: https://nodejs.org/')
  process.exit(1)
}

const main = require('../lib/index.js')

main()
