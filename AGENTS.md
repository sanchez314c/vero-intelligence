# Project: Vero Intelligence

## Overview

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Vero Intelligence is an AI-powered truth verification and intelligence analysis system. It processes claims, statements, and data points to verify accuracy and provide confidence scores.

## Development Commands

### Installation

```bash
pnpm install
```

### Development

```bash
pnpm run dev
```

### Build

```bash
pnpm run build
```

### Testing

```bash
pnpm run test
```

## Project Structure

This is a pnpm monorepo with turbo:

- `apps/` - Application packages
- `packages/` - Shared library packages
- `services/` - Backend services
- `infrastructure/` - Infrastructure as code

## Environment Setup

1. Install dependencies: `pnpm install`
2. Copy `.env.example` to `.env` and configure
3. Run database services if needed
4. Start development server: `pnpm run dev`

## Key Technologies

- Node.js with pnpm workspace
- Turbo for build system
- TypeScript
- React (frontend applications)
- AI/ML integration for verification algorithms

## Notes

- This project uses pnpm workspaces
- Turbo handles build orchestration and caching
- Environment variables are documented in `.env.example`

---

_Last Updated: 2026-02-07_
