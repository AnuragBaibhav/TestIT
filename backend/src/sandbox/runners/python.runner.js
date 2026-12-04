const { execFile } = require('child_process');
const { writeFile, unlink } = require('fs/promises');
const path = require('path');
const os = require('os');
const crypto = require('crypto');
const env = require('../../config/env');

const PYTHON_CANDIDATES = process.platform === 'win32'
  ? ['python', 'py', 'python3']
  : ['python3', 'python'];

function execPythonBinary(bin, args, stdin, timeout) {
  return new Promise((resolve) => {
    const start = Date.now();
    const child = execFile(bin, args, { timeout, maxBuffer: 1024 * 1024 }, (err, stdout, stderr) => {
      const elapsed = Date.now() - start;
      if (err) {
        if (err.code === 'ENOENT' || err.code === 'EACCES') {
          return resolve({ unavailable: true, error: err.message });
        }
        return resolve({
          stdout: stdout || '',
          stderr: stderr || err.message,
          exitCode: typeof err.code === 'number' ? err.code : 1,
          timedOut: Boolean(err.killed),
          executionTimeMs: elapsed,
        });
      }
      resolve({
        stdout: stdout || '',
        stderr: stderr || '',
        exitCode: 0,
        timedOut: false,
        executionTimeMs: elapsed,
      });
    });

    child.stdin.on('error', () => {});
    child.stdin.end(String(stdin ?? ''));
  });
}

async function runPython(code, stdin = '', options = {}) {
  const id = crypto.randomBytes(8).toString('hex');
  const scriptPath = path.join(os.tmpdir(), `testit_${id}.py`);

  let fullCode = code;
  if (options.callArgsExpr !== undefined) {
    const fnName = options.functionName || '';
    fullCode = `${code}

import json as __json
__candidates = [${fnName ? `'${fnName}',` : ''}'solution', 'two_sum', 'twoSum', 'is_valid', 'search', 'merge', 'max_sub_array', 'solve']
__fn = None
for __name in __candidates:
    if __name in locals() and callable(locals()[__name]):
        __fn = locals()[__name]
        break
if __fn is not None:
    __res = __fn(${options.callArgsExpr})
    if __res is not None:
        print(__res if isinstance(__res, str) else __json.dumps(__res, separators=(',', ':')))
`;
  }

  try {
    await writeFile(scriptPath, fullCode, 'utf8');
    for (const bin of PYTHON_CANDIDATES) {
      const args = bin === 'py' ? ['-3', scriptPath] : [scriptPath];
      const result = await execPythonBinary(bin, args, stdin, env.SANDBOX_TIMEOUT_MS);
      if (!result.unavailable) {
        return result;
      }
    }
    return {
      stdout: '',
      stderr: 'Python runtime is not installed or accessible in this environment. Switch to JavaScript or install Python 3.',
      exitCode: 127,
      timedOut: false,
      executionTimeMs: 0,
    };
  } catch (err) {
    return {
      stdout: '',
      stderr: err.message,
      exitCode: 1,
      timedOut: false,
      executionTimeMs: 0,
    };
  } finally {
    try {
      await unlink(scriptPath);
    } catch {
      // ignore cleanup error
    }
  }
}

module.exports = { runPython };
