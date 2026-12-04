const { execFile } = require('child_process');
const { writeFile, unlink } = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const env = require('../../config/env');

function compileWith(compiler, srcPath, binPath, timeout) {
  return new Promise((resolve) => {
    execFile(compiler, [srcPath, '-o', binPath, '-std=c++17'], { timeout, maxBuffer: 1024 * 1024 }, (err, _stdout, stderr) => {
      if (err) {
        return resolve({
          ok: false,
          unavailable: err.code === 'ENOENT',
          stderr: stderr || err.message,
          timedOut: Boolean(err.killed),
        });
      }
      resolve({ ok: true });
    });
  });
}

async function runCpp(code, stdin = '') {
  const start = Date.now();
  const id = crypto.randomBytes(8).toString('hex');
  const srcPath = path.join(os.tmpdir(), `testit_${id}.cpp`);
  const binPath = path.join(os.tmpdir(), `testit_${id}${process.platform === 'win32' ? '.exe' : ''}`);

  const cleanup = async () => {
    try { await unlink(srcPath); } catch { /* ignore */ }
    try { await unlink(binPath); } catch { /* ignore */ }
  };

  try {
    await writeFile(srcPath, code, 'utf8');

    let compiled = await compileWith('g++', srcPath, binPath, Math.max(env.SANDBOX_TIMEOUT_MS, 10000));
    if (!compiled.ok && compiled.unavailable) {
      compiled = await compileWith('clang++', srcPath, binPath, Math.max(env.SANDBOX_TIMEOUT_MS, 10000));
    }

    if (!compiled.ok) {
      await cleanup();
      return {
        stdout: '',
        stderr: compiled.unavailable
          ? 'C++ compiler (g++ / clang++) is not installed on this host. Switch to JavaScript or install MinGW/GCC.'
          : compiled.stderr,
        exitCode: compiled.unavailable ? 127 : 1,
        timedOut: compiled.timedOut,
        executionTimeMs: Date.now() - start,
      };
    }

    return await new Promise((resolve) => {
      const child = execFile(binPath, [], { timeout: env.SANDBOX_TIMEOUT_MS, maxBuffer: 1024 * 1024 }, async (runErr, runStdout, runStderr) => {
        const elapsed = Date.now() - start;
        await cleanup();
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
      });

      child.stdin.on('error', () => {});
      child.stdin.end(String(stdin ?? ''));
    });
  } catch (err) {
    await cleanup();
    return {
      stdout: '',
      stderr: err.message,
      exitCode: 1,
      timedOut: false,
      executionTimeMs: Date.now() - start,
    };
  }
}

module.exports = { runCpp };
