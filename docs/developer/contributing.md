# Contributing

## Setup

1. `npm install`
2. `npm run build` or `npm run start:<target>`

## Common Commands

- `npm run start:web`
- `npm run start:electron`
- `npm run start:web:backend`
- `npm run lint`

## Rules

1. Put new feature in `src/features/<feature-name>`.
2. For new extensions, add to `src/features/extensions/first-party`.
3. For new devices, add to `src/features/devices/first-party`.
4. Keep docstrings in TSDoc format (`@microsoft/tsdoc` compatible).
5. Add tests for new feature contracts (unit or skeleton integration tests).

## Pull Request Checklist

1. Lint passes.
2. Unit tests pass for touched features.
3. Docs updated in `docs/developer`, `docs/api`, and `docs/user`, especially for new features or public API changes.
4. All code is documented with TSDoc comments.
