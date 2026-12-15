"use server";

// ============================================================
// 🛒 Câu chuyện sản phẩm — ONE paid vision request reads the product photos
// and returns the approved-facts draft (uses, allowed / forbidden claims,
// visible parts with boxes for the photo guide, setup steps, buyer questions)
// plus 6–8 pain → solution → result story angles. The creator reviews and
// approves before anything is generated. No hidden retry.
// ============================================================
import { getOpenAIClient } from "@/lib/openai/client";
import { logOpenAiUsage } from "@/lib/ai/usage";
import {
  buildProductStoryAnalysisPrompt,
  normalizeProductStoryAnalysis,
  type ProductStoryAnalysis,
  type ProductStoryAnalysisInput,
} from "@/lib/product-story/product-story";
import type { ActionResult } from "@/types";

const MAX_IMAGES = 4;

function parseJsonObject(text: string): unknown {
  const stripped = text.replace(/^\s*```(?:json)?\s*/i, "").replace(/\s*```\s*$/i, "").trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  return JSON.parse(start >= 0 && end > start ? stripped.slice(start, end + 1) : stripped);
}

export async function analyzeProductStory(raw: ProductStoryAnalysisInput): Promise<ActionResult<ProductStoryAnalysis>> {
  const input: ProductStoryAnalysisInput = {
    product_name: raw.product_name?.slice(0, 300),
    description: raw.description?.slice(0, 3000),
    verified_uses: raw.verified_uses?.slice(0, 3000),
    verified_claims: raw.verified_claims?.slice(0, 3000),
    seller_specs: raw.seller_specs?.slice(0, 3000),
    images: (raw.images ?? []).filter(Boolean).slice(0, MAX_IMAGES),
  };
  if ((input.images?.length ?? 0) === 0) {
    return { success: false, error: "Hãy tải ít nhất một ảnh sản phẩm rõ trước khi phân tích.", code: "PRODUCT_IMAGE_REQUIRED" };
  }

  const systemPrompt = "You are a careful commercial product analyst and short-video story editor for Vietnamese affiliate creators. Never invent specifications or advertising claims. Return JSON only.";
  const userPrompt = buildProductStoryAnalysisPrompt(input);
  const model = process.env.OPENAI_PRODUCT_ANALYSIS_MODEL || "gpt-4.1-mini";
  let text = "";
  try {
    const response = await getOpenAIClient().chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: [
            { type: "text", text: userPrompt },
            ...(input.images ?? []).map((base64) => ({
              type: "image_url" as const,
              image_url: { url: `data:image/jpeg;base64,${base64}`, detail: "high" as const },
            })),
          ],
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.4,
      max_tokens: 6000,
    });
    logOpenAiUsage({
      stage: "product_story_analysis",
      model,
      usage: response.usage,
      promptParts: [systemPrompt, userPrompt],
      imageCount: input.images?.length ?? 0,
    });
    text = response.choices[0]?.message?.content?.trim() ?? "";
  } catch (error) {
    console.error("[Product Story] analysis failed:", error);
    return { success: false, error: "Không đọc được ảnh sản phẩm lúc này. Không có lượt AI dự phòng nào được gọi; bạn có thể bấm phân tích lại, hoặc tự điền công dụng bên dưới.", code: "PRODUCT_STORY_ANALYSIS_FAILED" };
  }

  try {
    const analysis = normalizeProductStoryAnalysis(parseJsonObject(text), input.product_name ?? "");
    if (!analysis) throw new Error("empty analysis");
    return { success: true, data: analysis };
  } catch (error) {
    console.error("[Product Story] invalid analysis:", error);
    return { success: false, error: "AI đã đọc ảnh nhưng kết quả chưa dùng được. Hãy thử lại với ảnh rõ hơn, hoặc tự điền công dụng bên dưới.", code: "PRODUCT_STORY_INVALID" };
  }
}
