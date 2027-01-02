<div align="center">
  <img src="./static/TypeScript-Project-Generator.png" alt="TypeScript Project Generator">
</div>


[![NPM version](https://img.shields.io/npm/v/typescript-project-generator.svg?style=flat)](https://www.npmjs.com/package/typescript-project-generator)
[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/blob/master/LICENSE)
[![Code Style: Biome](https://img.shields.io/badge/code_style-biome-60a5fa.svg)](https://biomejs.dev/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](https://reactjs.org/docs/how-to-contribute.html#your-first-pull-request)
[![Test](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/actions/workflows/test.yml/badge.svg?branch=master)](https://github.com/AnthonyLzq/TypeScriptProjectGenerator/actions/workflows/test.yml)

# TypeScript Project Generator

A modern CLI tool that creates production-ready TypeScript projects with opinionated but flexible configuration. Generate complete project boilerplates with modern tooling and best practices in seconds.

## ⚡ Quick Start

```bash
# Install globally
npm i -g typescript-project-generator

# Generate a new project
tpg
```

## What's New in v7.0.0

- **Test Framework Choice**: Interactive selection between Jest and Vitest
- **Modern Standards**: ES2022 target with strict TypeScript configuration  
- **Enhanced Validation**: Strict project name validation (lowercase, numbers, hyphens)
- **Node.js v18+**: Required by v7.0.0, see [Prerequisites](#prerequisites) for the current minimum
- **Biome Integration**: Ultra-fast linting and formatting out of the box

## Generated Project Features

### Core Development Tools
- **TypeScript**: ES2023 target with strict configuration
- **Test Framework**: Choose between Jest or Vitest during setup
- **Biome**: Modern linter and formatter (replaces ESLint + Prettier)
- **Docker**: Production-ready Dockerfile with the active Node.js LTS
- **GitHub Actions**: Complete CI/CD workflows

### Project Structure
Your generated project includes all essential files:

- `.env` - Environment variables template
- `biome.json` - Modern linter and formatter configuration
- `.biomeignore` - Files to exclude from Biome processing
- `.gitignore` - Git ignore patterns
- `CHANGELOG.md` - Project changelog template
- `Dockerfile` - Production-ready container configuration
- `pnpm-workspace.yaml` - pnpm settings, like the packages allowed to run install scripts (pnpm 11 or newer)
- `.yarnrc.yml` and `.yarn/releases/` - yarn settings, and the yarn 4 that the project uses (only with yarn)
- `jest.config.js` or `vitest.config.mts` - Test framework configuration
- `LICENSE` - Your chosen license file
- `package.json` - Project dependencies and scripts
- `README.md` - Comprehensive project documentation
- `tsconfig.base.json` - Base TypeScript configuration
- `tsconfig.json` - Main TypeScript configuration
- `src/index.ts` - Main application entry point
- `test/index.test.ts` - Initial test file
- `.github/workflows/` - Complete CI/CD pipeline

## Interactive Setup Process

The generator guides you through a comprehensive setup with the following prompts:

### Project Information
- **Project name** - Validates lowercase, numbers, and hyphens only
- **Description** - Brief project description
- **Keywords** - Tags for package.json discoverability
- **Author name** - Your name for package.json and LICENSE
- **GitHub username** - For repository URLs and package.json

### Technical Configuration  
- **License type** - Choose from popular licenses (MIT, Apache-2.0, GPL-3.0, etc.)
- **Package manager** - npm, yarn 4, or pnpm support
- **Test framework** - **NEW!** Choose between Jest or Vitest
- **Default port** - For server applications (optional)
- **GitHub repository** - Repository name for CI/CD integration
- **Heroku deployment** - Optional CD workflow for Heroku

### Test Framework Choice

**Jest** (Traditional)
- Mature and stable testing framework
- Extensive ecosystem and community support
- Zero-config setup for most TypeScript projects
- Built-in code coverage and mocking

**Vitest** (Modern)
- Ultra-fast test execution with native ES modules
- Vite-powered with instant HMR during testing
- TypeScript-first design and configuration
- Modern API with Jest-compatible assertions

## Generated Project Structure

After completing setup, your project will have this structure:

```
📂.github
 ┣ 📂workflows
   ┣ 📜lint.yml
   ┗ 📜test.yml
📂src
 ┗ 📜index.ts
📂test
 ┗ 📜index.test.ts
📜.biomeignore
📜.dockerignore
📜.env
📜.gitignore
📜biome.json
📜CHANGELOG.md
📜Dockerfile
📜jest.config.js OR vitest.config.mts
📜LICENSE
📜package.json
📜README.md
📜tsconfig.base.json
📜tsconfig.json
📜pnpm-lock.yaml (or package-lock.json or yarn.lock)
📜pnpm-workspace.yaml (with pnpm 11 or newer)
📜.yarnrc.yml and 📂.yarn (with yarn)
```

After generation, `git` will be initialized and dependencies will be installed based on your chosen package manager.

## Prerequisites

- **Node.js v24.11+ or v26+** - LTS versions that are still maintained
- **Internet connection** - For installing packages and fetching license content
- **Git** - For repository initialization

## Installation

**This tool is designed to be installed globally** to create new projects anywhere on your system.

```console
npm i -g typescript-project-generator
```

## Usage

Run the generator from any directory where you want to create your new project:

```console
tpg
```

The interactive CLI will guide you through the complete setup process with modern validation and helpful prompts.

## Generated Dependencies

Dependencies are installed at the latest version within a pinned range, so a new major release cannot break a freshly generated project.

### Core Dependencies (Always Included)

- [`@biomejs/biome`](https://www.npmjs.com/package/@biomejs/biome) - Modern linter and formatter
- [`@types/node`](https://www.npmjs.com/package/@types/node) - Node.js type definitions
- [`commit-and-tag-version`](https://www.npmjs.com/package/commit-and-tag-version) - Versioning and changelog of the `release` script
- [`dotenv`](https://www.npmjs.com/package/dotenv) - Environment variable management
- [`nodemon`](https://www.npmjs.com/package/nodemon) - Development file watcher
- [`tsx`](https://www.npmjs.com/package/tsx) - TypeScript execution for Node.js
- [`typescript`](https://www.npmjs.com/package/typescript) - TypeScript compiler

### Test Framework Dependencies

**When choosing Jest:**
- [`@babel/core`](https://www.npmjs.com/package/@babel/core), [`@babel/preset-env`](https://www.npmjs.com/package/@babel/preset-env), [`@babel/preset-typescript`](https://www.npmjs.com/package/@babel/preset-typescript), [`@babel/plugin-proposal-decorators`](https://www.npmjs.com/package/@babel/plugin-proposal-decorators) and [`babel-jest`](https://www.npmjs.com/package/babel-jest) - TypeScript support for Jest
- [`@types/jest`](https://www.npmjs.com/package/@types/jest)
- [`jest`](https://www.npmjs.com/package/jest)

Jest only supports the standard decorators. If you enable `experimentalDecorators`, choose Vitest.

**When choosing Vitest:**
- [`vitest`](https://www.npmjs.com/package/vitest)
- [`vite`](https://www.npmjs.com/package/vite) - Required by `vitest`

### How These Versions Are Maintained

The ranges live in [`lib/template`](lib/template/package.json), where GitHub can report their vulnerabilities. Every month, Dependabot proposes updating them, and the CI generates and runs a project with each test framework to verify the new ranges.

Its `overrides` replace vulnerable versions that the packages of Jest still require. Projects with Jest include them: in `overrides` with npm, in `resolutions` with yarn and pnpm 10 or older, and in `pnpm-workspace.yaml` with newer versions of pnpm. They do not affect the other packages of the project, and each one only replaces the vulnerable range that Jest requires today: when you update to a Jest that does not accept that range anymore, it stops having effect and you can remove it.

## 🔄 Migration from Older Versions

If you're upgrading from a previous version of TPG:

- **ESLint → Biome**: Projects now use Biome for faster linting and formatting
- **Jest vs Vitest**: New projects can choose their preferred test framework
- **ES2023**: Updated TypeScript target for modern JavaScript features
- **TypeScript 7**: `tsx` replaces `ts-node`, and Babel replaces `ts-jest`, because they do not support it. The tests do not check types anymore, the new `typecheck` script does
- **Yarn 4**: Projects generated with yarn use it instead of yarn 1. They include it, and the yarn that you have installed runs it, even if it is yarn 1.22
- **Node.js v24.11+ or v26+**: Older versions are no longer supported

## Contributing

## Hey, this project use to contain a backend generator!

Yes, it used to. But that approach has been deprecated in favor of my new backend framework, [Simba.js](https://www.npmjs.com/package/@anthonylzq/simba.js).

## Author

- **Anthony Luzquiños** - _Initial Work_ - _Documentation_ - [AnthonyLzq](https://github.com/AnthonyLzq).

## Contributors

- **Andree Anchi** - _Bug reports_ - [andreewaD](https://github.com/andreewD).
