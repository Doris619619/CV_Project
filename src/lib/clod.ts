type ChatMessage = {
  role: "system" | "user";
  content: string;
};

export type InterviewQuestion = {
  question: string;
  answer: string;
  analysis: string;
};

type ClodResponse = {
  choices?: Array<{
    message?: {
      content?:
        | string
        | Array<{
            type?: string;
            text?: string;
          }>
        | null;
    };
  }>;
  error?: {
    message?: string;
  };
};

const MAX_COMPLETION_TOKENS = 5000;

function requireEnv(name: "CLOD_BASE_URL" | "CLOD_MODEL" | "CLOD_API_KEY"): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
}

function normalizeBaseUrl(url: string): string {
  return url.endsWith("/") ? url.slice(0, -1) : url;
}

function cleanText(value: string | undefined): string {
  return value?.trim() || "";
}

function stripMarkdownCodeFence(value: string): string {
  const fencedMatch = value.trim().match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fencedMatch?.[1]?.trim() || value.trim();
}

function extractMessageContent(
  content:
    | string
    | Array<{
        type?: string;
        text?: string;
      }>
    | null
    | undefined,
): string {
  if (typeof content === "string") {
    return content.trim();
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => (typeof item?.text === "string" ? item.text : ""))
      .join("\n")
      .trim();
  }

  return "";
}

function summarizeForLog(value: string): string {
  return value.replace(/\s+/g, " ").trim().slice(0, 800);
}

function tryParseStructuredQuestions(value: string): InterviewQuestion[] {
  try {
    const parsed = JSON.parse(value) as { questions?: unknown; items?: unknown } | string;

    if (typeof parsed === "string") {
      return tryParseStructuredQuestions(parsed);
    }

    const normalized = normalizeItems(parsed.items ?? parsed.questions);
    if (normalized.length > 0) {
      return normalized;
    }
  } catch {
    // Ignore parse errors here and let callers try fallback strategies.
  }

  return [];
}

function decodeJsonStringFragment(value: string): string {
  try {
    return JSON.parse(`"${value}"`) as string;
  } catch {
    return value;
  }
}

function extractItemsByPattern(value: string): InterviewQuestion[] {
  const matches = value.matchAll(
    /"question"\s*:\s*"((?:\\.|[^"\\])*)"\s*,\s*"answer"\s*:\s*"((?:\\.|[^"\\])*)"\s*,\s*"analysis"\s*:\s*"((?:\\.|[^"\\])*)"/g,
  );

  return [...matches]
    .map((match) => ({
      question: cleanText(decodeJsonStringFragment(match[1] || "")),
      answer: cleanText(decodeJsonStringFragment(match[2] || "")),
      analysis: cleanText(decodeJsonStringFragment(match[3] || "")),
    }))
    .filter((item) => item.question && item.answer && item.analysis)
    .slice(0, 5);
}

function extractJsonCandidates(value: string): string[] {
  const cleaned = stripMarkdownCodeFence(value);
  const candidates = [cleaned];
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    candidates.push(cleaned.slice(firstBrace, lastBrace + 1));
  }

  return [...new Set(candidates.map((item) => item.trim()).filter(Boolean))];
}

function normalizeItems(items: unknown): InterviewQuestion[] {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item) => {
      if (!item || typeof item !== "object") {
        return null;
      }

      const record = item as Record<string, unknown>;
      const question = cleanText(typeof record.question === "string" ? record.question : undefined);
      const answer = cleanText(typeof record.answer === "string" ? record.answer : undefined);
      const analysis = cleanText(typeof record.analysis === "string" ? record.analysis : undefined);

      if (!question || !answer || !analysis) {
        return null;
      }

      return { question, answer, analysis };
    })
    .filter((item): item is InterviewQuestion => item !== null)
    .slice(0, 5);
}

function extractQuestions(content: string): InterviewQuestion[] {
  for (const candidate of extractJsonCandidates(content)) {
    const normalized = tryParseStructuredQuestions(candidate);
    if (normalized.length > 0) {
      return normalized;
    }
  }

  const extractedByPattern = extractItemsByPattern(content);
  if (extractedByPattern.length > 0) {
    return extractedByPattern;
  }

  return [];
}

function fallbackQuestions(content: string, language: "zh" | "en"): InterviewQuestion[] {
  if (content.includes('{"items"') || content.includes('"question"')) {
    return [];
  }

  return content
    .split(/\n+/)
    .map((line) => line.replace(/^\s*(?:[-*]|\d+[.)])\s*/, "").trim())
    .filter(Boolean)
    .slice(0, 5)
    .map((question) => ({
      question,
      answer:
        language === "zh"
          ? "模型未按结构化格式返回参考答案，请重新生成一次。"
          : "The model did not return a structured sample answer. Please try generating again.",
      analysis:
        language === "zh"
          ? "当前返回内容只能提取到问题文本，因此这里给出的是兜底提示。"
          : "Only the question text could be recovered from the response, so this is a fallback note.",
    }));
}

export async function generateInterviewQuestions(input: {
  resumeText: string;
  jobDescription?: string;
  language: "zh" | "en";
}): Promise<InterviewQuestion[]> {
  const baseUrl = normalizeBaseUrl(requireEnv("CLOD_BASE_URL"));
  const model = requireEnv("CLOD_MODEL");
  const apiKey = requireEnv("CLOD_API_KEY");
  const targetLanguage = input.language === "zh" ? "Chinese" : "English";

  const messages: ChatMessage[] = [
    {
      role: "system",
      content: [
        "You are a senior recruiter and interview coach.",
        `Generate exactly 5 likely interview questions in ${targetLanguage}.`,
        "Make the questions specific to the candidate's resume and optional job description.",
        "Avoid generic beginner-level questions when the resume shows strong project or research experience.",
        "Prefer realistic interviewer questions that test technical depth, decision-making, trade-offs, and project ownership.",
        "Each item must include:",
        "- question: one interview question",
        "- answer: a polished sample answer in 3 to 5 sentences",
        "- analysis: a practical explanation in 2 sentences",
        "The answer should sound like a strong candidate speaking in an interview, not like bullet-point notes.",
        "The analysis should explain what the interviewer is evaluating and why the answer is effective.",
        "Keep the writing concise but not shallow.",
        "Base the result on the candidate resume and optional job description.",
        'Return strict JSON only in this format: {"items":[{"question":"...","answer":"...","analysis":"..."}]}',
        "Do not include markdown fences or extra commentary.",
      ].join(" "),
    },
    {
      role: "user",
      content: [
        "Resume:",
        input.resumeText,
        "",
        "Job Description:",
        input.jobDescription?.trim() || "Not provided",
        "",
        `Output language: ${targetLanguage}`,
      ].join("\n"),
    },
  ];

  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.7,
      max_tokens: MAX_COMPLETION_TOKENS,
      messages,
    }),
  });

  const rawResponseText = await response.text();
  let data: ClodResponse | null = null;

  try {
    data = JSON.parse(rawResponseText) as ClodResponse;
  } catch {
    console.error("[clod] Non-JSON API response:", summarizeForLog(rawResponseText));
    throw new Error("The model API did not return valid JSON.");
  }

  if (!response.ok) {
    throw new Error(data.error?.message || "Failed to call the model API.");
  }

  const content = extractMessageContent(data.choices?.[0]?.message?.content);

  if (!content) {
    console.error("[clod] Empty model content:", summarizeForLog(rawResponseText));
    throw new Error("The model response was empty.");
  }

  const questions = extractQuestions(content);

  if (questions.length === 0) {
    const fallback = fallbackQuestions(content, input.language);

    if (fallback.length > 0) {
      return fallback;
    }

    console.error("[clod] Unusable model content:", summarizeForLog(content));
    throw new Error("The model did not return any usable questions.");
  }

  return questions.slice(0, 5);
}
