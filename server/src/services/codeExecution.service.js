import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';
import logger from '../utils/logger.js';

export const LANGUAGE_MAP = {
  java: { id: 91, name: 'Java (JDK 17)' },
  python: { id: 100, name: 'Python (3.12)' },
  cpp: { id: 105, name: 'C++ (GCC 14)' },
  javascript: { id: 102, name: 'JavaScript (Node 22)' },
  c: { id: 103, name: 'C (GCC 14)' },
};

const getJudge0Headers = () => {
  const headers = { 'Content-Type': 'application/json' };
  if (env.JUDGE0_API_KEY) {
    headers['X-RapidAPI-Key'] = env.JUDGE0_API_KEY;
    try {
      headers['X-RapidAPI-Host'] = new URL(env.JUDGE0_API_URL).host;
    } catch {
      // ignore invalid URL host extraction
    }
  }
  return headers;
};

const normalizeOutput = (str) => {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n')
    .trim();
};

/**
 * Execute a single code snippet safely inside Judge0 sandbox.
 */
async function executeInJudge0({ language, code, stdin = '' }) {
  const langConfig = LANGUAGE_MAP[language];
  if (!langConfig) {
    throw ApiError.badRequest(`Unsupported programming language: ${language}`);
  }

  const baseUrl = (env.JUDGE0_API_URL || 'https://ce.judge0.com').replace(/\/$/, '');
  const headers = getJudge0Headers();

  try {
    const response = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        source_code: code,
        language_id: langConfig.id,
        stdin: stdin || '',
        cpu_time_limit: 5,
        wall_time_limit: 10,
      }),
      signal: AbortSignal.timeout(20000),
    });

    if (!response.ok) {
      const text = await response.text();
      logger.error('Judge0 submission error', { status: response.status, body: text.slice(0, 300) });
      throw ApiError.serviceUnavailable(
        'Sandboxed code execution service is temporarily unavailable. Please try again.'
      );
    }

    let data = await response.json();

    // Poll briefly if Judge0 returned queued/processing status
    let pollAttempts = 0;
    while (data.status && data.status.id <= 2 && data.token && pollAttempts < 5) {
      pollAttempts++;
      await new Promise((r) => setTimeout(r, 1000));
      const pollRes = await fetch(`${baseUrl}/submissions/${data.token}?base64_encoded=false`, {
        headers,
        signal: AbortSignal.timeout(8000),
      });
      if (pollRes.ok) {
        data = await pollRes.json();
      } else {
        break;
      }
    }

    const statusId = data.status?.id || 0;
    const statusDesc = data.status?.description || 'Unknown';
    const stdout = data.stdout || '';
    const stderr = data.stderr || '';
    const compileOutput = data.compile_output || '';
    const timeMs = data.time ? Math.round(parseFloat(data.time) * 1000) : 0;
    const memoryKb = data.memory ? Number(data.memory) : 0;

    return {
      statusId,
      status: statusDesc,
      stdout,
      stderr,
      compileOutput,
      timeMs,
      memoryKb,
      isCompilationError: statusId === 6 || Boolean(compileOutput && !stdout && statusId !== 3),
      isRuntimeError: statusId >= 7 && statusId <= 14,
    };
  } catch (error) {
    if (error instanceof ApiError) throw error;
    logger.error('Judge0 execution failed', { error: error.message });
    throw ApiError.serviceUnavailable(`Code execution timed out or failed: ${error.message}`);
  }
}

/**
 * Run code against a single custom input or sample input.
 */
async function runSingleCode({ language, code, customInput = '' }) {
  return executeInJudge0({ language, code, stdin: customInput });
}

/**
 * Execute submitted code against an array of test cases in Judge0 sandbox.
 */
async function executeAgainstTestCases({ language, code, testCases = [] }) {
  if (!testCases || testCases.length === 0) {
    const single = await executeInJudge0({ language, code, stdin: '' });
    return {
      passedCount: single.isCompilationError || single.isRuntimeError ? 0 : 1,
      totalCount: 1,
      allPassed: !single.isCompilationError && !single.isRuntimeError,
      compilationError: single.compileOutput || '',
      runtimeError: single.stderr || '',
      averageTimeMs: single.timeMs,
      maxMemoryKb: single.memoryKb,
      testCaseResults: [
        {
          index: 0,
          input: '',
          expectedOutput: '',
          actualOutput: normalizeOutput(single.stdout),
          passed: !single.isCompilationError && !single.isRuntimeError,
          status: single.status,
          timeMs: single.timeMs,
          memoryKb: single.memoryKb,
          stderr: single.stderr,
          compileOutput: single.compileOutput,
        },
      ],
    };
  }

  const testCaseResults = [];
  let passedCount = 0;
  let totalTimeMs = 0;
  let maxMemoryKb = 0;
  let compilationError = '';
  let runtimeError = '';

  // Execute sequentially or in small batches to respect Judge0 CE rate limits cleanly
  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    const exec = await executeInJudge0({
      language,
      code,
      stdin: tc.input || '',
    });

    const actual = normalizeOutput(exec.stdout);
    const expected = normalizeOutput(tc.expectedOutput);
    const passed = !exec.isCompilationError && !exec.isRuntimeError && exec.statusId === 3 && actual === expected;

    if (passed) passedCount++;
    totalTimeMs += exec.timeMs;
    if (exec.memoryKb > maxMemoryKb) maxMemoryKb = exec.memoryKb;
    if (exec.compileOutput && !compilationError) compilationError = exec.compileOutput;
    if (exec.stderr && !runtimeError) runtimeError = exec.stderr;

    testCaseResults.push({
      index: i,
      input: tc.isSample !== false ? tc.input : '[Hidden Test Case]',
      expectedOutput: tc.isSample !== false ? expected : '[Hidden]',
      actualOutput: tc.isSample !== false ? actual : passed ? '[Matches Expected]' : '[Output Mismatch]',
      passed,
      status: passed ? 'Accepted' : exec.isCompilationError ? 'Compilation Error' : exec.isRuntimeError ? exec.status : 'Wrong Answer',
      timeMs: exec.timeMs,
      memoryKb: exec.memoryKb,
      stderr: exec.stderr,
      compileOutput: exec.compileOutput,
    });

    // If compilation failed, no need to execute remaining test cases
    if (exec.isCompilationError) {
      for (let j = i + 1; j < testCases.length; j++) {
        testCaseResults.push({
          index: j,
          input: testCases[j].isSample !== false ? testCases[j].input : '[Hidden Test Case]',
          expectedOutput: testCases[j].isSample !== false ? normalizeOutput(testCases[j].expectedOutput) : '[Hidden]',
          actualOutput: '',
          passed: false,
          status: 'Compilation Error',
          timeMs: 0,
          memoryKb: 0,
          stderr: '',
          compileOutput: exec.compileOutput,
        });
      }
      break;
    }
  }

  return {
    passedCount,
    totalCount: testCases.length,
    allPassed: passedCount === testCases.length,
    compilationError,
    runtimeError,
    averageTimeMs: testCaseResults.length > 0 ? Math.round(totalTimeMs / testCaseResults.length) : 0,
    maxMemoryKb,
    testCaseResults,
  };
}

export default {
  LANGUAGE_MAP,
  runSingleCode,
  executeAgainstTestCases,
};

