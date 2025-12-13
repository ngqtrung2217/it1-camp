import { NextRequest, NextResponse } from "next/server";

// Piston API Configuration from environment variables
const PISTON_API_URL =
  process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston";
const PISTON_API_KEY = process.env.PISTON_API_KEY; // Optional, for self-hosted instances

// Log configuration on startup (without exposing sensitive data)
console.log("[Piston] API URL:", PISTON_API_URL);
console.log(
  "[Piston] Auth:",
  PISTON_API_KEY ? "Enabled (key present)" : "Disabled (no key)"
);

// Supported languages from Piston
const PISTON_LANGUAGES: Record<
  string,
  { language: string; version: string; aliases: string[] }
> = {
  c: { language: "c", version: "10.2.0", aliases: ["gcc"] },
  cpp: { language: "c++", version: "10.2.0", aliases: ["cpp", "g++"] },
  d: { language: "d", version: "10.2.0", aliases: ["gdc"] },
  fortran: {
    language: "fortran",
    version: "10.2.0",
    aliases: ["fortran", "f90"],
  },
  javascript: {
    language: "javascript",
    version: "18.15.0",
    aliases: ["node-javascript", "node-js", "js"],
  },
  python: {
    language: "python",
    version: "3.10.0",
    aliases: ["py", "py3", "python3"],
  },
  java: { language: "java", version: "15.0.2", aliases: [] },
  go: { language: "go", version: "1.16.2", aliases: ["golang"] },
  ruby: { language: "ruby", version: "3.0.1", aliases: ["ruby3", "rb"] },
};

interface ExecuteRequest {
  sourceCode: string;
  language: string;
  stdin?: string;
  args?: string[];
}

interface TestCase {
  input: string;
  expectedOutput: string;
}

interface BatchExecuteRequest {
  sourceCode: string;
  language: string;
  testCases: TestCase[];
}

// Get headers for Piston API (Self-Hosted uses X-Piston-Key)
function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  if (PISTON_API_KEY) {
    headers["X-Piston-Key"] = PISTON_API_KEY;
  }

  return headers;
}

// Normalize language name
function normalizeLanguage(lang: string): string {
  const lower = lang.toLowerCase();

  // Direct match
  if (PISTON_LANGUAGES[lower]) {
    return lower;
  }

  // Check aliases
  for (const [key, value] of Object.entries(PISTON_LANGUAGES)) {
    if (value.aliases.includes(lower)) {
      return key;
    }
  }

  // Common mappings
  const mappings: Record<string, string> = {
    "c++": "cpp",
    python3: "python",
    py: "python",
    js: "javascript",
    node: "javascript",
    golang: "go",
    rb: "ruby",
  };

  return mappings[lower] || lower;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    console.log(`[Piston] Received ${action} request`);

    switch (action) {
      case "execute":
        return handleExecute(body);
      case "batch":
        return handleBatchExecute(body);
      case "runtimes":
        return getRuntimes();
      default:
        return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }
  } catch (error) {
    console.error("[Piston API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: String(error) },
      { status: 500 }
    );
  }
}

// Get available runtimes
async function getRuntimes() {
  try {
    console.log(
      "[Piston] Fetching runtimes from:",
      `${PISTON_API_URL}/runtimes`
    );

    const response = await fetch(`${PISTON_API_URL}/runtimes`, {
      headers: getHeaders(),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Piston] Runtimes error:", response.status, errorText);
      throw new Error(`Piston API error: ${response.statusText}`);
    }

    const runtimes = await response.json();
    console.log("[Piston] Runtimes fetched:", runtimes.length, "languages");
    return NextResponse.json({ runtimes });
  } catch (error) {
    console.error("[Piston] Runtimes error:", error);
    return NextResponse.json(
      { error: "Failed to fetch runtimes", details: String(error) },
      { status: 500 }
    );
  }
}

// Execute single code
async function handleExecute(data: ExecuteRequest) {
  const { sourceCode, language, stdin, args = [] } = data;

  const normalizedLang = normalizeLanguage(language);
  const langConfig = PISTON_LANGUAGES[normalizedLang];

  if (!langConfig) {
    return NextResponse.json(
      {
        error: "Unsupported language",
        supported: Object.keys(PISTON_LANGUAGES),
      },
      { status: 400 }
    );
  }

  try {
    const startTime = Date.now();

    const response = await fetch(`${PISTON_API_URL}/api/v2/execute`, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({
        language: langConfig.language,
        version: langConfig.version,
        files: [
          {
            name: getFileName(normalizedLang),
            content: sourceCode,
          },
        ],
        stdin: stdin || "",
        args: args,
        compile_timeout: 3000,
        run_timeout: 3000,
        compile_memory_limit: -1,
        run_memory_limit: -1,
      }),
    });

    const executionTime = Date.now() - startTime;

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Piston API error: ${response.status} - ${errorText}`);
    }

    const result = await response.json();

    // Process result
    const runOutput = result.run || {};
    const compileOutput = result.compile || {};

    const hasCompileError =
      compileOutput.code !== 0 && compileOutput.code !== undefined;
    const hasRuntimeError =
      runOutput.code !== 0 && runOutput.code !== undefined;

    return NextResponse.json({
      success: !hasCompileError && !hasRuntimeError,
      language: langConfig.language,
      version: langConfig.version,
      output: runOutput.stdout || "",
      stderr: runOutput.stderr || "",
      compile_output: compileOutput.output || compileOutput.stderr || "",
      exit_code: runOutput.code ?? compileOutput.code ?? 0,
      signal: runOutput.signal,
      execution_time: executionTime,
      compile_error: hasCompileError,
      runtime_error: hasRuntimeError,
    });
  } catch (error) {
    console.error("[Piston] Execute error:", error);
    return NextResponse.json(
      { error: "Code execution failed", details: String(error) },
      { status: 500 }
    );
  }
}

// Execute batch test cases
async function handleBatchExecute(data: BatchExecuteRequest) {
  const { sourceCode, language, testCases } = data;

  const normalizedLang = normalizeLanguage(language);
  const langConfig = PISTON_LANGUAGES[normalizedLang];

  if (!langConfig) {
    return NextResponse.json(
      { error: "Unsupported language" },
      { status: 400 }
    );
  }

  try {
    const results = [];
    let passedCount = 0;

    for (let i = 0; i < testCases.length; i++) {
      const testCase = testCases[i];
      const startTime = Date.now();

      const response = await fetch(`${PISTON_API_URL}/api/v2/execute`, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({
          language: langConfig.language,
          version: langConfig.version,
          files: [
            {
              name: getFileName(normalizedLang),
              content: sourceCode,
            },
          ],
          stdin: testCase.input || "",
          compile_timeout: 3000,
          run_timeout: 3000,
        }),
      });

      const executionTime = Date.now() - startTime;

      if (!response.ok) {
        results.push({
          id: i + 1,
          passed: false,
          error: "Execution failed",
          time: executionTime,
        });
        continue;
      }

      const result = await response.json();
      const runOutput = result.run || {};
      const actualOutput = (runOutput.stdout || "").trim();
      const expectedOutput = testCase.expectedOutput.trim();
      const passed = actualOutput === expectedOutput;

      if (passed) passedCount++;

      results.push({
        id: i + 1,
        passed,
        input: testCase.input,
        expected: expectedOutput,
        actual: actualOutput,
        stderr: runOutput.stderr,
        exit_code: runOutput.code,
        time: executionTime,
      });
    }

    return NextResponse.json({
      results,
      summary: {
        total: testCases.length,
        passed: passedCount,
        failed: testCases.length - passedCount,
        score: Math.round((passedCount / testCases.length) * 100),
      },
    });
  } catch (error) {
    console.error("[Piston] Batch execute error:", error);
    return NextResponse.json(
      { error: "Batch execution failed", details: String(error) },
      { status: 500 }
    );
  }
}

// Get appropriate file extension
function getFileName(language: string): string {
  const extensions: Record<string, string> = {
    c: "main.c",
    cpp: "main.cpp",
    d: "main.d",
    fortran: "main.f90",
    javascript: "main.js",
    python: "main.py",
    java: "Main.java",
    go: "main.go",
    ruby: "main.rb",
  };

  return extensions[language] || "main.txt";
}

export async function GET() {
  return NextResponse.json({
    service: "Piston Code Execution API",
    endpoint: PISTON_API_URL,
    supported_languages: Object.entries(PISTON_LANGUAGES).map(
      ([key, value]) => ({
        name: key,
        language: value.language,
        version: value.version,
        aliases: value.aliases,
      })
    ),
  });
}
