import { execFileSync } from 'child_process'
import path from 'path'

// The smoke test builds nothing itself: it relies on the CLI's dist output,
// which turbo guarantees exists because `test` dependsOn `^build`.
const SMOKE_TIMEOUT_MS = 15 * 60 * 1000

test(
  'fresh isolated install: flatfile --version runs without module resolution errors',
  () => {
    const scriptPath = path.join(__dirname, '..', '..', 'scripts', 'smoke-install.sh')

    const output = execFileSync('bash', [scriptPath], {
      encoding: 'utf8',
      timeout: SMOKE_TIMEOUT_MS,
    })

    expect(output).toMatch(/[0-9]+\.[0-9]+\.[0-9]+/)
    expect(output).not.toMatch(/Cannot find module|MODULE_NOT_FOUND/)
  },
  SMOKE_TIMEOUT_MS
)
