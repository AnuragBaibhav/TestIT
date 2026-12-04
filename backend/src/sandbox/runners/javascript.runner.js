const vm = require('vm');
const util = require('util');
const env = require('../../config/env');

function formatValue(val) {
  if (typeof val === 'string') return val;
  try {
    return JSON.stringify(val);
  } catch {
    return util.inspect(val, { depth: 4 });
  }
}

async function runJavaScript(code, stdin = '', options = {}) {
  const start = Date.now();
  const stdoutLines = [];
  const stderrLines = [];
  const inputStr = String(stdin ?? '');
  const inputLines = inputStr.split(/\r?\n/);
  let lineIndex = 0;

  const sandbox = {
    console: {
      log: (...args) => stdoutLines.push(args.map((a) => (typeof a === 'string' ? a : util.inspect(a))).join(' ')),
      info: (...args) => stdoutLines.push(args.map((a) => (typeof a === 'string' ? a : util.inspect(a))).join(' ')),
      warn: (...args) => stderrLines.push(args.map((a) => (typeof a === 'string' ? a : util.inspect(a))).join(' ')),
      error: (...args) => stderrLines.push(args.map((a) => (typeof a === 'string' ? a : util.inspect(a))).join(' ')),
    },
    readline: () => (lineIndex < inputLines.length ? inputLines[lineIndex++] : ''),
    readStdin: () => inputStr,
    INPUT: inputStr,
    process: {
      stdin: { read: () => inputStr },
      env: {},
    },
    require: (mod) => {
      if (mod === 'fs') {
        return {
          readFileSync: (fd) => {
            if (fd === 0 || fd === '/dev/stdin') return inputStr;
            throw new Error(`Sandbox blocked fs.readFileSync(${fd})`);
          },
        };
      }
      throw new Error(`Module "${mod}" is not allowed in sandbox`);
    },
    Buffer,
    Math,
    JSON,
    Date,
    Array,
    Object,
    String,
    Number,
    Boolean,
    Map,
    Set,
    WeakMap,
    WeakSet,
    RegExp,
    Error,
    TypeError,
    RangeError,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
  };

  const fnName = options.functionName || '';
  const callArgsExpr = options.callArgsExpr;

  let wrappedCode = code;
  if (callArgsExpr !== undefined) {
    wrappedCode = `
      ${code}
      ;(() => {
        const __candidates = [${fnName ? `'${fnName}',` : ''} 'solution', 'twoSum', 'isValid', 'search', 'merge', 'maxSubArray', 'solve'];
        let __fn = null;
        for (const name of __candidates) {
          try {
            const ref = eval('typeof ' + name + ' === "function" ? ' + name + ' : null');
            if (ref) { __fn = ref; break; }
          } catch {}
        }
        if (__fn) {
          const __out = __fn(${callArgsExpr});
          if (__out !== undefined) {
            console.log(typeof __out === 'string' ? __out : JSON.stringify(__out));
          }
        }
      })();
    `;
  } else {
    wrappedCode = `
      ${code}
      ;(() => {
        if (__hasPrinted()) return;
        try {
          if (typeof solution === 'function') {
            let __arg = ${JSON.stringify(inputStr)};
            try { __arg = JSON.parse(__arg); } catch {}
            const __res = solution(__arg);
            if (__res !== undefined) console.log(typeof __res === 'string' ? __res : JSON.stringify(__res));
          }
        } catch (e) {
          throw e;
        }
      })();
    `;
    sandbox.__hasPrinted = () => stdoutLines.length > 0 || stderrLines.length > 0;
  }

  try {
    const context = vm.createContext(sandbox);
    const script = new vm.Script(wrappedCode);
    script.runInContext(context, { timeout: env.SANDBOX_TIMEOUT_MS });
    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.join('\n'),
      exitCode: 0,
      timedOut: false,
      executionTimeMs: Date.now() - start,
    };
  } catch (err) {
    const timedOut = /timed out/i.test(err.message || '');
    return {
      stdout: stdoutLines.join('\n'),
      stderr: stderrLines.concat(err.message || String(err)).join('\n'),
      exitCode: 1,
      timedOut,
      executionTimeMs: Date.now() - start,
    };
  }
}

module.exports = { runJavaScript, formatValue };
