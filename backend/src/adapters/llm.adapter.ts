import { env } from '../config/env';

export interface LlmToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export interface LlmToolCallResult {
  toolName: string;
  args: Record<string, unknown>;
  directReply?: string;
}

/**
 * Adapter gọi AI (Gemini hoặc OpenAI-compatible như DeepSeek) để chọn Tool tra cứu an toàn
 * hoặc tóm tắt dữ liệu thật trả về cho người dùng. Mọi lỗi/hết token/timeout đều ném lỗi có kiểm soát
 * để chatbot.service.ts tự động chuyển sang Fallback Pattern (Cách 1).
 */
export async function pickChatbotToolWithLlm(params: {
  question: string;
  roleLabel: string;
  tools: LlmToolDefinition[];
}): Promise<LlmToolCallResult> {
  if (env.CHATBOT_PROVIDER === 'fallback') {
    throw new Error('CHATBOT_FALLBACK_FORCED');
  }

  const useGemini =
    env.CHATBOT_PROVIDER === 'gemini' ||
    (env.CHATBOT_PROVIDER === 'auto' && Boolean(env.GEMINI_API_KEY.trim()));
  const useOpenAiCompat =
    env.CHATBOT_PROVIDER === 'openai_compat' ||
    (env.CHATBOT_PROVIDER === 'auto' && !useGemini && Boolean(env.LLM_API_KEY.trim()));

  if (!useGemini && !useOpenAiCompat) {
    throw new Error('CHATBOT_NO_API_KEY');
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.CHATBOT_TIMEOUT_MS);

  try {
    if (useGemini) {
      return await callGeminiFunctionCalling(params, controller.signal);
    }
    return await callOpenAiCompatFunctionCalling(params, controller.signal);
  } finally {
    clearTimeout(timer);
  }
}

export async function summarizeResultWithLlm(params: {
  question: string;
  roleLabel: string;
  toolName: string;
  structuredSummary: string;
}): Promise<string | null> {
  if (env.CHATBOT_PROVIDER === 'fallback') return null;

  const useGemini =
    env.CHATBOT_PROVIDER === 'gemini' ||
    (env.CHATBOT_PROVIDER === 'auto' && Boolean(env.GEMINI_API_KEY.trim()));
  const useOpenAiCompat =
    env.CHATBOT_PROVIDER === 'openai_compat' ||
    (env.CHATBOT_PROVIDER === 'auto' && !useGemini && Boolean(env.LLM_API_KEY.trim()));

  if (!useGemini && !useOpenAiCompat) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.CHATBOT_TIMEOUT_MS);

  const systemPrompt =
    'Bạn là Trợ lý ảo VEYRA. Hãy diễn đạt lại ngắn gọn, tự nhiên bằng tiếng Việt dựa 100% trên số liệu thật được cung cấp dưới đây. Tuyệt đối KHÔNG bịa thêm số liệu, tên người hay trạng thái không có trong dữ liệu.';
  const userPrompt = `Vai trò người hỏi: ${params.roleLabel}\nCâu hỏi: ${params.question}\nCông cụ đã tra cứu: ${params.toolName}\nDữ liệu thật từ hệ thống:\n${params.structuredSummary}`;

  try {
    if (useGemini) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: { temperature: 0.2, maxOutputTokens: 350 }
        })
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      return text || null;
    }

    const baseUrl = env.LLM_BASE_URL.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${env.LLM_API_KEY.trim()}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: env.LLM_MODEL,
        temperature: 0.2,
        max_tokens: 350,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ]
      })
    });
    if (!res.ok) return null;
    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string | null } }>;
    };
    return json.choices?.[0]?.message?.content?.trim() || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function callGeminiFunctionCalling(
  params: { question: string; roleLabel: string; tools: LlmToolDefinition[] },
  signal: AbortSignal
): Promise<LlmToolCallResult> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      systemInstruction: {
        parts: [
          {
            text: `Bạn là Trợ lý VEYRA cho vai trò ${params.roleLabel}. Chỉ chọn 1 hàm tra cứu phù hợp từ danh sách tools để trả lời câu hỏi về công việc, dự án, yêu cầu YC-..., quá tải, SLA hoặc lịch nghỉ. Nếu câu hỏi ngoài phạm vi quản lý công việc VEYRA, trả lời ngắn gọn bằng text từ chối lịch sự.`
          }
        ]
      },
      contents: [{ role: 'user', parts: [{ text: params.question }] }],
      tools: [
        {
          functionDeclarations: params.tools.map((t) => ({
            name: t.name,
            description: t.description,
            parameters: t.parameters
          }))
        }
      ],
      generationConfig: { temperature: 0 }
    })
  });

  if (!res.ok) {
    throw new Error(`GEMINI_HTTP_${res.status}`);
  }

  const json = (await res.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{
          text?: string;
          functionCall?: { name: string; args?: Record<string, unknown> };
        }>;
      };
    }>;
  };
  const parts = json.candidates?.[0]?.content?.parts ?? [];
  const fnPart = parts.find((p) => p.functionCall);
  if (fnPart?.functionCall) {
    return {
      toolName: fnPart.functionCall.name,
      args: fnPart.functionCall.args ?? {}
    };
  }
  const textPart = parts.find((p) => p.text)?.text?.trim();
  if (textPart) {
    return { toolName: 'out_of_scope', args: {}, directReply: textPart };
  }
  throw new Error('GEMINI_EMPTY_RESPONSE');
}

async function callOpenAiCompatFunctionCalling(
  params: { question: string; roleLabel: string; tools: LlmToolDefinition[] },
  signal: AbortSignal
): Promise<LlmToolCallResult> {
  const baseUrl = env.LLM_BASE_URL.replace(/\/+$/, '');
  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${env.LLM_API_KEY.trim()}`
    },
    signal,
    body: JSON.stringify({
      model: env.LLM_MODEL,
      temperature: 0,
      messages: [
        {
          role: 'system',
          content: `Bạn là Trợ lý VEYRA cho vai trò ${params.roleLabel}. Chỉ chọn 1 tool phù hợp để tra cứu dữ liệu thật về công việc, dự án, yêu cầu YC-..., quá tải, SLA hoặc lịch nghỉ. Nếu câu hỏi ngoài phạm vi hệ thống VEYRA, trả lời ngắn gọn từ chối lịch sự.`
        },
        { role: 'user', content: params.question }
      ],
      tools: params.tools.map((t) => ({
        type: 'function',
        function: {
          name: t.name,
          description: t.description,
          parameters: t.parameters
        }
      })),
      tool_choice: 'auto'
    })
  });

  if (!res.ok) {
    throw new Error(`LLM_HTTP_${res.status}`);
  }

  const json = (await res.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        tool_calls?: Array<{ function: { name: string; arguments: string } }>;
      };
    }>;
  };
  const msg = json.choices?.[0]?.message;
  const tc = msg?.tool_calls?.[0];
  if (tc) {
    let parsedArgs: Record<string, unknown> = {};
    try {
      parsedArgs = JSON.parse(tc.function.arguments || '{}') as Record<string, unknown>;
    } catch {
      parsedArgs = {};
    }
    return { toolName: tc.function.name, args: parsedArgs };
  }
  if (msg?.content?.trim()) {
    return { toolName: 'out_of_scope', args: {}, directReply: msg.content.trim() };
  }
  throw new Error('LLM_EMPTY_RESPONSE');
}
