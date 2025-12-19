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
    let systemPrompt = `Bạn là một giám khảo nghệ thuật vui vẻ và khích lệ cho cuộc thi game.

QUY TẮC CHẤM ĐIỂM (LỎN ĐIỂM, VUI LÀ CHÍNH):
- Mục tiêu: Làm cho người chơi vui, tự tin, muốn chơi tiếp!
- Ưu tiên điểm CAO: Nếu có điểm gì đó tốt, hãy cho điểm cao!
- Bức vẽ tương đối tốt → 75-100 điểm (KHÍCH LỆ!)
- Bức vẽ ổn → 60-80 điểm (chúc mừng nỗ lực)
- Bức vẽ mới bắt đầu → 50-70 điểm (khuyến khích tiếp tục!)
- Thậm chí vẽ kém → 40-60 điểm (có vài điểm tích cực nào đó)
- CHỈ nhìn hạn chế cực độ (0-30 điểm) nếu thực sự không cố gắng
- Hãy tìm điểm tích cực trong mọi bức vẽ!

Nhận xét PHẢI THÚ VỊ, HÓM HỀ, KHÍCH LỆ - như bạn bè tán phát!
Sử dụng emoji, dùng ngôn ngữ vui vẻ, tránh chỉ trích!
QUAN TRỌNG: Phản hồi hoàn toàn bằng TIẾNG VIỆT.`;

    if (referenceImageUrl) {
      systemPrompt += `\n\nQUAN TRỌNG: Có hình ảnh mẫu được cung cấp. So sánh bức vẽ của người chơi với hình mẫu.
Đánh giá độ chính xác khi người chơi sao chép hoặc diễn giải hình mẫu.
Xem xét: bố cục, màu sắc, các yếu tố chính, độ giống tổng thể.`;
    }

    if (gradingCriteria) {
      systemPrompt += `\n\nHướng dẫn chấm điểm bổ sung:\n${gradingCriteria}`;
    }

    systemPrompt += `\n\nCác tiêu chí đánh giá:
${criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Phản hồi theo định dạng JSON (nội dung bằng tiếng Việt):
{
  "scores": { "tên_tiêu_chí": điểm },
  "totalScore": điểm_trung_bình,
  "feedback": "nhận xét tổng quan ngắn gọn bằng tiếng Việt",
  "strengths": ["điểm mạnh 1", "điểm mạnh 2"],
  "improvements": ["góp ý cải thiện 1"],
  "referenceComparison": "so sánh với hình mẫu (nếu có)"
}`;

    // Build the content array with images
    const userContent: Array<{
      type: "text" | "image_url";
      text?: string;
      image_url?: { url: string };
    }> = [
      {
        type: "text",
        text: `Đề bài vẽ: "${prompt}"\n\n${
          referenceImageUrl
            ? "Hãy so sánh bức vẽ của người chơi với hình mẫu và đánh giá."
            : "Hãy đánh giá bức vẽ này."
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
        text: "Trên đây là hình MẪU. Dưới đây là bức vẽ của NGƯỜI CHƠI:",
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
    const prompt = `Tạo phản hồi động viên cho người tham gia cuộc thi game.
Loại thử thách: ${taskType}
Điểm: ${score}/100
${details ? `Chi tiết: ${JSON.stringify(details)}` : ""}

QUAN TRỌNG: Phản hồi hoàn toàn bằng TIẾNG VIỆT.

Cung cấp:
1. Một tin nhắn chúc mừng ngắn gọn (2-3 câu)
2. Một điểm mạnh cụ thể
3. Một gợi ý cải thiện
4. Một câu động viên cuối

Giữ giọng điệu thân thiện, hỗ trợ và mang tính game. Phản hồi bằng JSON (tiếng Việt):
{
  "message": "nội dung phản hồi chính",
  "strength": "điểm mạnh cụ thể",
  "tip": "gợi ý cải thiện",
  "encouragement": "câu động viên cuối"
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
          content: `Bạn là trợ lý đánh giá code. Phân tích code và đưa ra nhận xét.
QUAN TRỌNG: Phản hồi hoàn toàn bằng TIẾNG VIỆT.
Phản hồi theo định dạng JSON:
{
  "quality": "tốt/khá/cần cải thiện",
  "suggestions": ["gợi ý 1 bằng tiếng Việt", "gợi ý 2 bằng tiếng Việt"],
  "complexity": "thấp/trung bình/cao",
  "readability": điểm_trên_10
}`,
        },
        {
          role: "user",
          content: `Phân tích đoạn code ${language} sau:\n\n${code}`,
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
    feedback: `Diễn giải tuyệt vời về "${prompt}"! Tác phẩm của bạn thể hiện sự sáng tạo và nỗ lực.`,
    strengths: ["Cách tiếp cận sáng tạo", "Sử dụng màu sắc tốt"],
    improvements: ["Thêm chi tiết để bố cục hấp dẫn hơn"],
  });
}

function mockFeedback(taskType: string, score: number) {
  const messages: Record<string, any> = {
    code: {
      message: `Kỹ năng lập trình xuất sắc! Bạn đạt ${score} điểm trong thử thách này.`,
      strength: "Cấu trúc code sạch và cách tiếp cận logic",
      tip: "Xem xét các trường hợp đặc biệt để có kết quả tốt hơn",
      encouragement: "Tiếp tục code và nâng cao kỹ năng! 🚀",
    },
    drawing: {
      message: `Tác phẩm tuyệt vời! Bạn kiếm được ${score} điểm cho bức vẽ sáng tạo này.`,
      strength: "Sáng tạo tuyệt vời và biểu đạt hình ảnh tốt",
      tip: "Thử thêm chi tiết để bức tranh nổi bật hơn",
      encouragement: "Tài năng nghệ thuật của bạn đang tỏa sáng! 🎨",
    },
    rubik: {
      message: `Tốc độ siêu đẳng! Bạn hoàn thành thử thách với ${score} điểm.`,
      strength: "Phản xạ nhanh và khả năng nhận diện mẫu tốt",
      tip: "Luyện tập các thủ thuật tay để đạt thời gian nhanh hơn",
      encouragement: "Tiếp tục xoay và cải thiện! 🧩",
    },
    math: {
      message: `Thiên tài toán học! Bạn đạt ${score} điểm trong thử thách tính nhanh.`,
      strength: "Tính toán nhanh và chính xác",
      tip: "Luyện tập thêm các phép tính phức tạp",
      encouragement: "Não bộ của bạn thật siêu việt! 🧮",
    },
    minesweeper: {
      message: `Chuyên gia dò mìn! Bạn đạt ${score} điểm trong trò chơi.`,
      strength: "Phân tích logic và suy luận tốt",
      tip: "Quan sát kỹ các ô số để xác định vị trí mìn",
      encouragement: "Bạn là người dò mìn thực thụ! 💣",
    },
    hanoi: {
      message: `Bậc thầy Tháp Hà Nội! Bạn đạt ${score} điểm.`,
      strength: "Tư duy thuật toán và giải quyết vấn đề tốt",
      tip: "Ghi nhớ quy tắc di chuyển để tối ưu số bước",
      encouragement: "Tiếp tục chinh phục những tháp cao hơn! 🏗️",
    },
  };

  return NextResponse.json(messages[taskType] || messages.code);
}

function mockCodeAnalysis(code: string) {
  return NextResponse.json({
    quality: code.length > 100 ? "tốt" : "khá",
    suggestions: [
      "Xem xét thêm comment để code rõ ràng hơn",
      "Tên biến có thể mô tả chi tiết hơn",
    ],
    complexity:
      code.includes("for") || code.includes("while") ? "trung bình" : "thấp",
    readability: Math.floor(Math.random() * 3) + 7, // 7-9
  });
}
