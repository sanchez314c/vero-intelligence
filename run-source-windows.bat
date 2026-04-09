@echo off
echo === Running Vero Intelligence from source (Windows) ===

if exist "package.json" (
    if not exist "node_modules" call pnpm install
    call pnpm run dev
)
