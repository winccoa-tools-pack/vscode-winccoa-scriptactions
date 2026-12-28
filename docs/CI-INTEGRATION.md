# CI and WinCC OA integration tests

The CI workflow runs extension-host tests with `npm run test:unit` on Windows
and `npm run test:unit:coverage` on Linux. The latter produces
`coverage/unitTests/lcov.info` and `coverage/unitTests/coverage-summary.json`.
Both commands fail if no tests run.

The execution tests use a local Node executable as a fake controller to check
command construction, argument forwarding, and error handling. They do not
execute CTRL code or verify WinCC OA, event connections, or a real project.

Real WinCC OA integration tests are not implemented. `npm run test:integration`
fails explicitly rather than reporting the unit tests as integration tests.
The CI integration job remains disabled until a working WinCC OA test
environment and tests are available; the Docker setup is tracked in
[winccoa-tools-pack/.github#117](https://github.com/winccoa-tools-pack/.github/issues/117).
