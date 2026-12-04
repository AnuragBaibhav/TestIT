const { execFile } = require('child_process');
const { mkdtemp, writeFile, rm } = require('fs/promises');
const path = require('path');
const os = require('os');
const env = require('../../config/env');

function extractClassName(code) {
  const match = code.match(/public\s+class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  if (match) return match[1];
  const anyClass = code.match(/class\s+([A-Za-z_][A-Za-z0-9_]*)/);
  return anyClass ? anyClass[1] : 'Solution';
}

function runJava(code, stdin = '') {
  return new Promise(async (resolve) => {
    const start = Date.now();
    let tempDir = null;
    try {
      tempDir = await mkdtemp(path.join(os.tmpdir(), 'testit_java_'));
      const className = extractClassName(code);
      const srcPath = path.join(tempDir, `${className}.java`);
      await writeFile(srcPath, code, 'utf8');

      execFile('javac', [srcPath], { timeout: Math.max(env.SANDBOX_TIMEOUT_MS, 10000), maxBuffer: 1024 * 1024 }, (compileErr, _stdout, compileStderr) => {
        if (compileErr) {
          rm(tempDir, { recursive: true, force: true }).catch(() => {});
          const isMissing = compileErr.code === 'ENOENT';
          return resolve({
            stdout: '',
            stderr: isMissing
              ? 'Java compiler (javac) is not installed on this host.'
              : (compileStderr || compileErr.message),
            exitCode: 1,
            timedOut: Boolean(compileErr.killed),
            executionTimeMs: Date.now() - start,
          });
        }

        const child = execFile(
          'java',
          ['-cp', tempDir, className],
          { timeout: env.SANDBOX_TIMEOUT_MS, maxBuffer: 1024 * 1024 },
          (runErr, runStdout, runStderr) => {
            const elapsed = Date.now() - start;
            rm(tempDir, { recursive: true, force: true }).catch(() => {});
            if (runErr) {
              return resolve({
                stdout: runStdout || '',
                stderr: runStderr || runErr.message,
                exitCode: typeof runErr.code === 'number' ? runErr.code : 1,
                timedOut: Boolean(runErr.killed),
                executionTimeMs: elapsed,
              });
            }
            resolve({
              stdout: runStdout || '',
              stderr: runStderr || '',
              exitCode: 0,
              timedOut: false,
              executionTimeMs: elapsed,
            });
          }
        );

        child.stdin.on('error', () => {});
        child.stdin.end(String(stdin ?? ''));
      });
    } catch (err) {
      if (tempDir) rm(tempDir, { recursive: true, force: true }).catch(() => {});
      resolve({
        stdout: '',
        stderr: err.message,
        exitCode: 1,
        timedOut: false,
        executionTimeMs: Date.now() - start,
      });
    }
  });
}

module.exports = { runJava };
