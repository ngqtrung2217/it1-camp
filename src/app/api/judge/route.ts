import { NextRequest, NextResponse } from "next/server";

// Judge0 API Configuration - supports both RapidAPI and self-hosted
const JUDGE0_URL =
  process.env.JUDGE0_API_URL ||
  process.env.JUDGE0_URL ||
  "https://judge0-ce.p.rapidapi.com";
const JUDGE0_API_KEY = process.env.JUDGE0_API_KEY;
const IS_SELF_HOSTED =
  JUDGE0_URL.includes("localhost") ||
  !JUDGE0_URL.includes("rapidapi") ||
  process.env.JUDGE0_SELF_HOSTED === "true";

// Build headers based on whether it's self-hosted or RapidAPI
function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (IS_SELF_HOSTED) {
    // Self-hosted Judge0 uses X-Auth-Token
    if (JUDGE0_API_KEY) {
      headers["X-Auth-Token"] = JUDGE0_API_KEY;
    }
  } else {
    // RapidAPI uses X-RapidAPI-Key
    if (JUDGE0_API_KEY) {
      headers["X-RapidAPI-Key"] = JUDGE0_API_KEY;
      headers["X-RapidAPI-Host"] = "judge0-ce.p.rapidapi.com";
    }
  }

  return headers;
}

// Language IDs for Judge0
const LANGUAGE_IDS: Record<string, number> = {
  javascript: 63,
  python: 71,
  python3: 71,
  c: 50,
  cpp: 54,
  java: 62,
  csharp: 51,
  go: 60,
  rust: 73,
  typescript: 74,
};

interface SubmissionRequest {
  sourceCode: string;
  language: string;
  stdin?: string;
  expectedOutput?: string;
  cpuTimeLimit?: number;
  memoryLimit?: number;
}

interface TestCase {
  input: string;
  expectedOutput: string;
}

interface BatchSubmissionRequest {
  sourceCode: string;
  language: string;
  testCases: TestCase[];
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "submit") {
      return handleSubmission(body);
    } else if (action === "batch") {
      return handleBatchSubmission(body);
    } else if (action === "status") {
      return getSubmissionStatus(body.token);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("[Judge API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function handleSubmission(data: SubmissionRequest) {
  const {
    sourceCode,
    language,
    stdin,
    expectedOutput,
    cpuTimeLimit = 2,
    memoryLimit = 128000,
  } = data;

  const languageId = LANGUAGE_IDS[language.toLowerCase()];
  if (!languageId) {
    return NextResponse.json(
      { error: "Unsupported language" },
      { status: 400 }
    );
  }

  // If no Judge0 API key, use mock response
  if (!JUDGE0_API_KEY) {
    return mockSubmission(sourceCode, stdin, expectedOutput);
  }

  try {
    const response = await fetch(`${JUDGE0_URL}/submissions?wait=true`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        source_code: Buffer.from(sourceCode).toString("base64"),
        language_id: languageId,
        stdin: stdin ? Buffer.from(stdin).toString("base64") : undefined,
        expected_output: expectedOutput
          ? Buffer.from(expectedOutput).toString("base64")
          : undefined,
        cpu_time_limit: cpuTimeLimit,
        memory_limit: memoryLimit,
      }),
    });

    if (!response.ok) {
      throw new Error(`Judge0 API error: ${response.statusText}`);
    }

    const result = await response.json();

    return NextResponse.json({
      token: result.token,
      status: result.status,
      stdout: result.stdout
        ? Buffer.from(result.stdout, "base64").toString()
        : null,
      stderr: result.stderr
        ? Buffer.from(result.stderr, "base64").toString()
        : null,
      compile_output: result.compile_output
        ? Buffer.from(result.compile_output, "base64").toString()
        : null,
      time: result.time,
      memory: result.memory,
      passed: result.status?.id === 3, // Accepted
    });
  } catch (error) {
    console.error("[Judge0] Submission error:", error);
    return NextResponse.json({ error: "Judge0 API error" }, { status: 500 });
  }
}

async function handleBatchSubmission(data: BatchSubmissionRequest) {
  const { sourceCode, language, testCases } = data;

  const languageId = LANGUAGE_IDS[language.toLowerCase()];
  if (!languageId) {
    return NextResponse.json(
      { error: "Unsupported language" },
      { status: 400 }
    );
  }

  // If no Judge0 API key, use mock response
  if (!JUDGE0_API_KEY) {
    return mockBatchSubmission(sourceCode, testCases);
  }

  try {
    // Create batch submissions
    const submissions = testCases.map((tc) => ({
      source_code: Buffer.from(sourceCode).toString("base64"),
      language_id: languageId,
      stdin: Buffer.from(tc.input).toString("base64"),
      expected_output: Buffer.from(tc.expectedOutput).toString("base64"),
      cpu_time_limit: 2,
      memory_limit: 128000,
    }));

    const response = await fetch(`${JUDGE0_URL}/submissions/batch?wait=true`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ submissions }),
    });

    if (!response.ok) {
      throw new Error(`Judge0 API error: ${response.statusText}`);
    }

    const results = await response.json();

    const processed = results.map((result: any, index: number) => ({
      id: index + 1,
      input: testCases[index].input,
      expectedOutput: testCases[index].expectedOutput,
      actualOutput: result.stdout
        ? Buffer.from(result.stdout, "base64").toString().trim()
        : "",
      passed: result.status?.id === 3,
      status: result.status?.description || "Unknown",
      time: result.time,
      memory: result.memory,
      error: result.stderr
        ? Buffer.from(result.stderr, "base64").toString()
        : null,
    }));

    const passedCount = processed.filter((r: any) => r.passed).length;
    const score = Math.round((passedCount / testCases.length) * 100);

    return NextResponse.json({
      results: processed,
      passedCount,
      totalCount: testCases.length,
      score,
    });
  } catch (error) {
    console.error("[Judge0] Batch submission error:", error);
    return NextResponse.json({ error: "Judge0 API error" }, { status: 500 });
  }
}

async function getSubmissionStatus(token: string) {
  if (!JUDGE0_API_KEY || !token) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  try {
    const response = await fetch(`${JUDGE0_URL}/submissions/${token}`, {
      headers: {
        "X-RapidAPI-Key": JUDGE0_API_KEY,
        "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com",
      },
    });

    if (!response.ok) {
      throw new Error(`Judge0 API error: ${response.statusText}`);
    }

    const result = await response.json();

    return NextResponse.json({
      token: result.token,
      status: result.status,
      stdout: result.stdout
        ? Buffer.from(result.stdout, "base64").toString()
        : null,
      stderr: result.stderr
        ? Buffer.from(result.stderr, "base64").toString()
        : null,
      time: result.time,
      memory: result.memory,
    });
  } catch (error) {
    console.error("[Judge0] Status check error:", error);
    return NextResponse.json({ error: "Judge0 API error" }, { status: 500 });
  }
}

// Mock functions for development without API key
function mockSubmission(
  sourceCode: string,
  stdin?: string,
  expectedOutput?: string
) {
  // Simulate some execution time
  const executionTime = (Math.random() * 0.5 + 0.1).toFixed(3);
  const memory = Math.floor(Math.random() * 5000 + 3000);

  // Simple mock: check if code looks reasonable
  const passed = sourceCode.length > 10 && !sourceCode.includes("syntax error");
  const mockOutput = expectedOutput || "Output generated";

  return NextResponse.json({
    token: `mock_${Date.now()}`,
    status: {
      id: passed ? 3 : 4,
      description: passed ? "Accepted" : "Wrong Answer",
    },
    stdout: mockOutput,
    stderr: null,
    compile_output: null,
    time: executionTime,
    memory: memory,
    passed,
  });
}

function mockBatchSubmission(sourceCode: string, testCases: TestCase[]) {
  const results = testCases.map((tc, index) => {
    // Random pass/fail with bias towards passing
    const passed = Math.random() > 0.3;
    const executionTime = (Math.random() * 0.5 + 0.1).toFixed(3);
    const memory = Math.floor(Math.random() * 5000 + 3000);

    return {
      id: index + 1,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: passed ? tc.expectedOutput : "Different output",
      passed,
      status: passed ? "Accepted" : "Wrong Answer",
      time: executionTime,
      memory: memory,
      error: null,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  const score = Math.round((passedCount / testCases.length) * 100);

  return NextResponse.json({
    results,
    passedCount,
    totalCount: testCases.length,
    score,
  });
}
