const { runJavaScript } = require('./runners/javascript.runner');
const { runPython } = require('./runners/python.runner');
const { runJava } = require('./runners/java.runner');
const { runCpp } = require('./runners/cpp.runner');

async function executeCodeInSandbox({ language = 'javascript', code = '', stdin = '', options = {} }) {
  const lang = String(language || 'javascript').toLowerCase();
  try {
    if (lang === 'python' || lang === 'py') return await runPython(code, stdin, options);
    if (lang === 'java') return await runJava(code, stdin, options);
    if (lang === 'cpp' || lang === 'c++') return await runCpp(code, stdin, options);
    return await runJavaScript(code, stdin, options);
  } catch (err) {
    return {
      stdout: '',
      stderr: err.message || 'Execution failed',
      exitCode: 1,
      timedOut: false,
      executionTimeMs: 0,
    };
  }
}

module.exports = { executeCodeInSandbox };
