const { executeCodeInSandbox } = require('./executor');

function normalizeOutput(str) {
  return String(str ?? '')
    .trim()
    .replace(/\r\n/g, '\n');
}

function normalizeCompact(str) {
  return normalizeOutput(str).replace(/\s+/g, '');
}

async function runTestCases({ language = 'javascript', code = '', testCases = [], stdin = '', functionName = '' }) {
  if (Array.isArray(testCases) && testCases.length > 0) {
    const results = [];
    for (let i = 0; i < testCases.length; i++) {
      const tc = testCases[i];
      const useFunctionCall =
        tc.callArgsExpr !== undefined ||
        (tc.mode === 'function' && (language === 'javascript' || language === 'python'));

      const result = await executeCodeInSandbox({
        language,
        code,
        stdin: tc.stdin ?? tc.input ?? '',
        options: useFunctionCall
          ? { functionName: tc.functionName || functionName, callArgsExpr: tc.callArgsExpr ?? tc.input }
          : {},
      });

      const gotRaw = normalizeOutput(result.stdout);
      const expectedRaw = normalizeOutput(tc.expected);
      const passed =
        result.exitCode === 0 &&
        (gotRaw === expectedRaw || normalizeCompact(gotRaw) === normalizeCompact(expectedRaw));

      results.push({
        id: tc.id || i + 1,
        input: tc.displayInput || tc.stdin || tc.input || '',
        expected: expectedRaw,
        got: gotRaw || (result.stderr ? `Error: ${result.stderr.split('\n')[0]}` : ''),
        passed,
        stderr: result.stderr || '',
        exitCode: result.exitCode,
        timedOut: Boolean(result.timedOut),
        executionTimeMs: result.executionTimeMs || 0,
      });
    }
    return {
      type: 'testCases',
      results,
      passedCount: results.filter((r) => r.passed).length,
      totalCount: results.length,
    };
  }

  const result = await executeCodeInSandbox({ language, code, stdin });
  return {
    type: 'freeRun',
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    exitCode: result.exitCode ?? 0,
    timedOut: Boolean(result.timedOut),
    executionTimeMs: result.executionTimeMs || 0,
  };
}

module.exports = { runTestCases };
