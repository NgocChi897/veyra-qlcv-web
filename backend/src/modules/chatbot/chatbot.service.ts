import { pickChatbotToolWithLlm, summarizeResultWithLlm } from '../../adapters/llm.adapter';
import { chatbotRepository } from './chatbot.repository';
import {
  ChatbotActor,
  ChatbotLink,
  ChatbotItem,
  ChatbotRole,
  executeChatbotTool,
  getAllowedToolDefinitions,
  isInternalRole,
  isManagerRole
} from './chatbot.tools';

export interface ChatbotAskResult {
  answer: string;
  stats?: string[];
  items?: ChatbotItem[];
  links?: ChatbotLink[];
  suggestions: string[];
  mode: 'AI' | 'FALLBACK';
  toolUsed: string;
}

const ROLE_LABELS: Record<ChatbotRole, string> = {
  ADMIN: 'Quản trị Hệ thống',
  LANH_DAO: 'Lãnh đạo / Phê duyệt',
  DIEU_PHOI: 'Điều phối / Quản lý Đơn vị',
  THUC_THI: 'Cán bộ / Người thực thi',
  NGUOI_YEU_CAU: 'Khách hàng / Người đề xuất',
  KHACH: 'Khách hàng (/portal)'
};

export function getQuickSuggestionsForRole(role: ChatbotRole): string[] {
  if (!isInternalRole(role)) {
    return ['Tra cứu mã YC-...', 'Thời gian xử lý SLA'];
  }
  if (!isManagerRole(role)) {
    return ['Việc cần làm của tôi', 'Việc sắp đến hạn', 'Việc quá hạn của tôi', 'Lịch nghỉ cá nhân'];
  }
  return ['Xem tiến độ dự án', 'Ai đang quá tải?', 'Sự cố SLA đang mở', 'Tổng quan KPI hệ thống'];
}

function normalizeVi(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function classifyIntentRuleBased(
  question: string,
  role: ChatbotRole
): { toolName: string; args: Record<string, unknown>; directReply?: string } {
  const ycMatch = question.match(/YC-[A-Z0-9-]+/i);
  if (ycMatch) {
    return { toolName: 'getRequestStatus', args: { code: ycMatch[0].toUpperCase() } };
  }

  const norm = normalizeVi(question);

  if (/^(xin chao|chao|hello|hi|alo)\b/.test(norm)) {
    return {
      toolName: 'greeting',
      args: {},
      directReply: 'Xin chào bạn! 👋 Tôi là VEYRA – trợ lý ảo của hệ thống. Bạn có thể chọn nhanh một gợi ý bên dưới hoặc nhập câu hỏi cần tra cứu.'
    };
  }

  if (norm.includes('qua tai') || norm.includes('tai nhan su') || norm.includes('khoi luong')) {
    return { toolName: 'getTeamWorkload', args: {} };
  }

  if (norm.includes('su co') || norm.includes('dieu phoi')) {
    return { toolName: 'getSlaIssues', args: {} };
  }

  if (norm.includes('du an')) {
    const afterProj = question.split(/dự án|du an/i)[1]?.replace(/["'“”?.!]/g, '').trim();
    const keyword = afterProj && afterProj.length >= 2 && afterProj.length <= 50 ? afterProj : undefined;
    return { toolName: 'getProjectProgress', args: keyword ? { keyword } : {} };
  }

  if (norm.includes('kpi') || norm.includes('dashboard') || norm.includes('tong quan') || norm.includes('toan he thong') || norm.includes('toan don vi')) {
    return { toolName: 'getDashboardSummary', args: {} };
  }

  if (norm.includes('cho duyet') || norm.includes('cho tiep nhan') || norm.includes('phieu moi')) {
    return { toolName: 'getPendingRequests', args: {} };
  }

  if (norm.includes('lich nghi') || norm.includes('nghi phep') || norm.includes('cong tac')) {
    return { toolName: 'getMyLeaves', args: {} };
  }

  if (norm.includes('qua han') || norm.includes('tre han')) {
    if (isManagerRole(role) && !norm.includes('cua toi') && !norm.includes('toi')) {
      return { toolName: 'getSlaIssues', args: {} };
    }
    return { toolName: 'getMyTasks', args: { filter: 'OVERDUE' } };
  }

  if (norm.includes('sap den han') || norm.includes('sap han')) {
    return { toolName: 'getMyTasks', args: { filter: 'UPCOMING' } };
  }

  if (
    norm.includes('viec cua toi') ||
    norm.includes('viec can lam') ||
    norm.includes('cong viec') ||
    norm.includes('nhiem vu') ||
    norm.includes('duoc giao')
  ) {
    if (!isInternalRole(role)) {
      return { toolName: 'getMyTasks', args: {} }; // Triggers permission_denied for guest/requester
    }
    return { toolName: 'getMyTasks', args: { filter: 'ALL' } };
  }

  if (norm.includes('sla') || norm.includes('thoi gian xu ly') || norm.includes('huong dan')) {
    return { toolName: 'getSlaGuide', args: {} };
  }

  if (norm.includes('tra cuu') || norm.includes('phieu') || norm.includes('yeu cau')) {
    return { toolName: 'getRequestStatus', args: { code: '' } };
  }

  return {
    toolName: 'out_of_scope',
    args: {},
    directReply:
      'Xin lỗi, tôi hiện chỉ hỗ trợ các nội dung liên quan đến quản lý công việc, dự án, yêu cầu và SLA trên hệ thống VEYRA.'
  };
}

export const chatbotService = {
  async ask(question: string, actor: ChatbotActor): Promise<ChatbotAskResult> {
    const suggestions = getQuickSuggestionsForRole(actor.vai_tro);
    const roleLabel = ROLE_LABELS[actor.vai_tro] ?? actor.vai_tro;
    const allowedTools = getAllowedToolDefinitions(actor.vai_tro);

    let mode: 'AI' | 'FALLBACK' = 'FALLBACK';
    let decision: { toolName: string; args: Record<string, unknown>; directReply?: string };

    // Phương án A (Ưu tiên): Gọi AI Function Calling
    try {
      decision = await pickChatbotToolWithLlm({
        question,
        roleLabel,
        tools: allowedTools
      });
      mode = 'AI';
    } catch {
      // Fallback Pattern: Khi API AI hết token/429/timeout/lỗi mạng/chưa cấu hình -> chuyển ngay sang Cách 1
      decision = classifyIntentRuleBased(question, actor.vai_tro);
      mode = 'FALLBACK';
    }

    let result: ChatbotAskResult;

    if (decision.directReply) {
      result = {
        answer: decision.directReply,
        suggestions,
        mode,
        toolUsed: decision.toolName
      };
    } else {
      const toolOut = await executeChatbotTool(decision.toolName, decision.args, actor);
      let finalAnswer = toolOut.answer;

      // Nếu đang ở chế độ AI và có dữ liệu thật, thử diễn giải mượt hơn (lỗi thì giữ nguyên câu chuẩn)
      if (mode === 'AI' && toolOut.toolUsed !== 'permission_denied' && toolOut.toolUsed !== 'out_of_scope') {
        const rawSummary = [
          toolOut.answer,
          ...(toolOut.stats ?? []),
          ...(toolOut.items?.map((i) => `${i.title} (${i.badge ?? ''} ${i.subtitle ?? ''})`) ?? [])
        ].join('\n');
        const polished = await summarizeResultWithLlm({
          question,
          roleLabel,
          toolName: toolOut.toolUsed,
          structuredSummary: rawSummary
        });
        if (polished) {
          finalAnswer = polished;
        }
      }

      result = {
        answer: finalAnswer,
        stats: toolOut.stats,
        items: toolOut.items,
        links: toolOut.links,
        suggestions,
        mode,
        toolUsed: toolOut.toolUsed
      };
    }

    await chatbotRepository.saveHistory({
      ma_nguoi_dung: actor.ma_nguoi_dung,
      vai_tro: actor.vai_tro,
      cau_hoi: question,
      cau_tra_loi: result.answer,
      che_do: result.mode,
      cong_cu_da_goi: result.toolUsed
    });

    return result;
  },

  async getHistory(userId: string) {
    return chatbotRepository.getRecentHistory(userId, 20);
  },

  async getBadge(userId: string, role: ChatbotRole) {
    return chatbotRepository.countActionableForBadge(userId, role);
  }
};
