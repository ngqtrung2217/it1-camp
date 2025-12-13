import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

// OpenAI Configuration
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

interface GradeDrawingRequest {
  imageBase64?: string; // Player's drawing (base64 or URL)
  playerImageUrl?: string; // Player's drawing URL
  referenceImageUrl?: string; // Reference image URL for comparison
  prompt: string;
  criteria?: string[];
  gradingCriteria?: string; // Custom grading instructions from task
}

interface GenerateFeedbackRequest {
  taskType: "code" | "drawing" | "rubik";
  score: number;
  details?: Record<string, unknown>;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "grade_drawing") {
      return gradeDrawing(body);
    } else if (action === "generate_feedback") {
      return generateFeedback(body);
    } else if (action === "analyze_code") {
      return analyzeCode(body);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("[AI API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

async function gradeDrawing(data: GradeDrawingRequest) {
  const {
    imageBase64,
    playerImageUrl,
    referenceImageUrl,
    prompt,
    criteria = ["creativity", "accuracy", "technique"],
    gradingCriteria,
  } = data;

  // Get player image (from base64 or URL)
  const playerImage =
    playerImageUrl ||
    (imageBase64?.startsWith("data:")
      ? imageBase64
      : imageBase64
      ? `data:image/png;base64,${imageBase64}`
      : null);

  if (!playerImage) {
    return NextResponse.json(
      { error: "No player image provided" },
      { status: 400 }
    );
  }

  // If no OpenAI API key, use mock response
  if (!openai) {
    return mockDrawingGrade(prompt, criteria);
  }

  try {
    // Build the system prompt
    let systemPrompt = `You are an expert art judge for a game competition. 
Evaluate the player's drawing based on the given prompt and criteria.
Score each criteria from 0-100 and provide brief feedback.`;

    if (referenceImageUrl) {
      systemPrompt += `\n\nIMPORTANT: A reference image is provided. Compare the player's drawing to this reference.
Evaluate how accurately the player has replicated or interpreted the reference image.
Consider: composition, colors, key elements, overall resemblance.`;
    }

    if (gradingCriteria) {
      systemPrompt += `\n\nAdditional Grading Instructions:\n${gradingCriteria}`;
    }

    systemPrompt += `\n\nCriteria to evaluate:
${criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Respond in JSON format:
{
  "scores": { "criteria_name": score },
  "totalScore": average_score,
  "feedback": "brief overall feedback",
  "strengths": ["strength1", "strength2"],
  "improvements": ["improvement1"],
  "referenceComparison": "how well it matches the reference (if provided)"
}`;

    // Build the content array with images
    const userContent: Array<{
      type: "text" | "image_url";
      text?: string;
      image_url?: { url: string };
    }> = [
      {
        type: "text",
        text: `Drawing prompt: "${prompt}"\n\n${
          referenceImageUrl
            ? "Please compare the player's drawing to the reference image and evaluate."
            : "Please evaluate this drawing."
        }`,
      },
    ];

    // Add reference image first (if provided)
    if (referenceImageUrl) {
      userContent.push({
        type: "image_url",
        image_url: { url: referenceImageUrl },
      });
      userContent.push({
        type: "text",
        text: "Above is the REFERENCE image. Below is the PLAYER's drawing:",
      });
    }

    // Add player's drawing
    userContent.push({
      type: "image_url",
      image_url: { url: playerImage },
    });

    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_VISION_MODEL || "gpt-4o-mini",
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: userContent as OpenAI.Chat.ChatCompletionContentPart[],
        },
      ],
      max_tokens: 800,
    });

    const content = response.choices[0]?.message?.content || "";

    // Parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return NextResponse.json(result);
    }

    throw new Error("Failed to parse AI response");
  } catch (error) {
    console.error("[OpenAI] Drawing grade error:", error);
    return mockDrawingGrade(prompt, criteria);
  }
}

async function generateFeedback(data: GenerateFeedbackRequest) {
  const { taskType, score, details } = data;

  // If no OpenAI API key, use mock response
  if (!openai) {
    return mockFeedback(taskType, score);
  }

  try {
    const prompt = `Generate encouraging feedback for a game competition participant.
Task type: ${taskType}
Score: ${score}/100
${details ? `Details: ${JSON.stringify(details)}` : ""}

Provide:
1. A brief congratulatory message (2-3 sentences)
2. One specific strength
3. One tip for improvement
4. A motivational closing

Keep it friendly, supportive, and game-themed. Respond in JSON:
{
  "message": "main feedback message",
  "strength": "specific strength",
  "tip": "improvement tip",
  "encouragement": "motivational closing"
}`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 300,
    });

    const content = response.choices[0]?.message?.content || "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return NextResponse.json(result);
    }

    throw new Error("Failed to parse AI response");
  } catch (error) {
    console.error("[OpenAI] Feedback generation error:", error);
    return mockFeedback(taskType, score);
  }
}

async function analyzeCode(data: { code: string; language: string }) {
  const { code, language } = data;

  // If no OpenAI API key, use mock response
  if (!openai) {
    return mockCodeAnalysis(code);
  }

  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a code review assistant. Analyze the code and provide feedback.
Respond in JSON format:
{
  "quality": "good/fair/needs-improvement",
  "suggestions": ["suggestion1", "suggestion2"],
  "complexity": "low/medium/high",
  "readability": score_out_of_10
}`,
        },
        {
          role: "user",
          content: `Analyze this ${language} code:\n\n${code}`,
        },
      ],
      max_tokens: 300,
    });

    const content = response.choices[0]?.message?.content || "";
    const jsonMatch = content.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      return NextResponse.json(result);
    }

    throw new Error("Failed to parse AI response");
  } catch (error) {
    console.error("[OpenAI] Code analysis error:", error);
    return mockCodeAnalysis(code);
  }
}

// Mock functions for development
function mockDrawingGrade(prompt: string, criteria: string[]) {
  const scores: Record<string, number> = {};
  criteria.forEach((c) => {
    scores[c] = Math.floor(Math.random() * 30) + 70; // 70-100
  });

  const totalScore = Math.round(
    Object.values(scores).reduce((a, b) => a + b, 0) / criteria.length
  );

  return NextResponse.json({
    scores,
    totalScore,
    feedback: `Great interpretation of "${prompt}"! Your artwork shows creativity and effort.`,
    strengths: ["Creative approach", "Good use of colors"],
    improvements: ["Add more details to enhance the composition"],
  });
}

function mockFeedback(taskType: string, score: number) {
  const messages: Record<string, any> = {
    code: {
      message: `Excellent coding skills! You scored ${score} points on this challenge.`,
      strength: "Clean code structure and logical approach",
      tip: "Consider edge cases for even better results",
      encouragement: "Keep coding and level up your skills! 🚀",
    },
    drawing: {
      message: `Fantastic artwork! You earned ${score} points for your creative drawing.`,
      strength: "Great creativity and visual expression",
      tip: "Try adding more details to make it pop",
      encouragement: "Your artistic talent is shining! 🎨",
    },
    rubik: {
      message: `Speed demon! You completed the challenge with ${score} points.`,
      strength: "Quick reflexes and pattern recognition",
      tip: "Practice the finger tricks for faster times",
      encouragement: "Keep twisting and improving! 🧩",
    },
  };

  return NextResponse.json(messages[taskType] || messages.code);
}

function mockCodeAnalysis(code: string) {
  return NextResponse.json({
    quality: code.length > 100 ? "good" : "fair",
    suggestions: [
      "Consider adding comments for clarity",
      "Variable names could be more descriptive",
    ],
    complexity:
      code.includes("for") || code.includes("while") ? "medium" : "low",
    readability: Math.floor(Math.random() * 3) + 7, // 7-9
  });
}
