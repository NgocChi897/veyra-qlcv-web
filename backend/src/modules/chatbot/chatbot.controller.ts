import { Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { chatbotService, getQuickSuggestionsForRole } from './chatbot.service';
import { ChatbotRole } from './chatbot.tools';

export const chatbotController = {
  async askInternal(req: Request, res: Response) {
    const { question } = req.body as { question: string };
    const actor = {
      ma_nguoi_dung: req.user!.ma_nguoi_dung,
      vai_tro: req.user!.vai_tro_he_thong as ChatbotRole
    };
    const data = await chatbotService.ask(question, actor);
    return sendSuccess(res, data);
  },

  async askPublic(req: Request, res: Response) {
    const { question } = req.body as { question: string };
    const data = await chatbotService.ask(question, {
      ma_nguoi_dung: null,
      vai_tro: 'KHACH'
    });
    return sendSuccess(res, data);
  },

  async getSuggestions(req: Request, res: Response) {
    const role = (req.user?.vai_tro_he_thong ?? 'KHACH') as ChatbotRole;
    return sendSuccess(res, {
      vai_tro: role,
      suggestions: getQuickSuggestionsForRole(role)
    });
  },

  async getHistory(req: Request, res: Response) {
    const rows = await chatbotRepositorySafeHistory(req.user!.ma_nguoi_dung);
    return sendSuccess(res, rows);
  },

  async getBadge(req: Request, res: Response) {
    const data = await chatbotService.getBadge(
      req.user!.ma_nguoi_dung,
      req.user!.vai_tro_he_thong as ChatbotRole
    );
    return sendSuccess(res, data);
  }
};

async function chatbotRepositorySafeHistory(userId: string) {
  return chatbotService.getHistory(userId);
}
