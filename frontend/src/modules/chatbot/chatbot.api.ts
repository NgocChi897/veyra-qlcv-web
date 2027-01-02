import { apiClient } from '../../lib/apiClient';

export interface ChatbotItem {
  title: string;
  subtitle?: string;
  badge?: string;
}

export interface ChatbotLink {
  label: string;
  path: string;
}

export interface ChatbotResponse {
  answer: string;
  stats?: string[];
  items?: ChatbotItem[];
  links?: ChatbotLink[];
  suggestions: string[];
  mode: 'AI' | 'FALLBACK';
  toolUsed: string;
}

export const chatbotApi = {
  async askInternal(question: string): Promise<ChatbotResponse> {
    const res = await apiClient.post<{ data: ChatbotResponse }>('/chatbot/ask', { question });
    return res.data.data;
  },

  async askPublic(question: string): Promise<ChatbotResponse> {
    const res = await apiClient.post<{ data: ChatbotResponse }>('/chatbot/public-ask', { question });
    return res.data.data;
  },

  async getSuggestions(): Promise<{ vai_tro: string; suggestions: string[] }> {
    const res = await apiClient.get<{ data: { vai_tro: string; suggestions: string[] } }>('/chatbot/suggestions');
    return res.data.data;
  },

  async getBadge(): Promise<{ count: number; reason: string }> {
    const res = await apiClient.get<{ data: { count: number; reason: string } }>('/chatbot/badge');
    return res.data.data;
  }
};
