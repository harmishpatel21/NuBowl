// Launches the Vitest CLI (used by the npm test scripts).
//
// Vitest 5 on Windows loads a second copy of "vitest" when the working directory
// has a lowercase drive letter (e.g. VS Code terminals open in `d:\...`), and every
// test then fails with "Vitest failed to find the current suite". Normalising the
// drive letter before Vitest starts avoids it. No-op on macOS/Linux (and in CI).
const upperDrive = (p) => p.replace(/^([a-z]):/, (_, d) => `${d.toUpperCase()}:`);

let cli = new URL("../node_modules/vitest/vitest.mjs", import.meta.url).href;
if (process.platform === "win32") {
  process.chdir(upperDrive(process.cwd()));
  cli = cli.replace(/^file:\/\/\/([a-z]):/, (_, d) => `file:///${d.toUpperCase()}:`);
}

await import(cli);
