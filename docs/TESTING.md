# Testing Guide (LoanManagement)

This repository uses **Jest** for both unit tests and integration tests under `server/tests/`.

## Running Tests

```bash
cd server
npm test
# Run only unit tests
npx jest tests/unit --runInBand --forceExit
```

> **Note:** Write all server test files using Jest globals (`describe`, `test`, `expect`, `jest`) rather than `node:test`, so they are picked up cleanly by `LoanManagement CI`.
