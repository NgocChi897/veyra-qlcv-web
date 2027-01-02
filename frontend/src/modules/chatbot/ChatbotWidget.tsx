import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  ChevronRight,
  Clock,
  ClipboardList,
  FolderKanban,
  MessageSquare,
  Minus,
  Send,
  ShieldAlert,
  UserCheck,
  X
} from 'lucide-react';
import { chatbotApi, ChatbotItem, ChatbotLink } from './chatbot.api';

interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  stats?: string[];
  items?: ChatbotItem[];
  links?: ChatbotLink[];
}

interface ChatbotWidgetProps {
  mode?: 'internal' | 'public';
  userRole?: string;
  userName?: string;
}

function getDefaultSuggestions(mode: 'internal' | 'public', role?: string): string[] {
  if (mode === 'public' || role === 'NGUOI_YEU_CAU') {
    return ['Tra cứu mã YC-...', 'Thời gian xử lý SLA'];
  }
  if (role === 'THUC_THI') {
    return ['Việc cần làm của tôi', 'Việc sắp đến hạn', 'Việc quá hạn của tôi', 'Lịch nghỉ cá nhân'];
  }
  return ['Xem tiến độ dự án', 'Ai đang quá tải?', 'Sự cố SLA đang mở', 'Tổng quan KPI hệ thống'];
}

function pickChipIcon(label: string) {
  const low = label.toLowerCase();
  if (low.includes('yc-') || low.includes('tra cứu')) return ClipboardList;
  if (low.includes('dự án') || low.includes('kpi')) return FolderKanban;
  if (low.includes('sla') || low.includes('sự cố')) return ShieldAlert;
  if (low.includes('quá tải') || low.includes('việc')) return UserCheck;
  return Clock;
}

export function ChatbotWidget({ mode = 'internal', userRole, userName }: ChatbotWidgetProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<string[]>(() => getDefaultSuggestions(mode, userRole));
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSuggestions(getDefaultSuggestions(mode, userRole));
  }, [mode, userRole]);

  useEffect(() => {
    if (open && !minimized && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open, minimized, loading]);

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setErrorMsg('Bạn vui lòng nhập câu hỏi để tôi có thể hỗ trợ nhé!');
      return;
    }
    if (trimmed.length > 500) {
      setErrorMsg('Nội dung câu hỏi quá dài. Vui lòng rút gọn câu hỏi dưới 500 ký tự.');
      return;
    }

    setErrorMsg(null);
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = mode === 'public' ? await chatbotApi.askPublic(trimmed) : await chatbotApi.askInternal(trimmed);
      if (res.suggestions?.length) {
        setSuggestions(res.suggestions);
      }
      const botMsg: ChatMessage = {
        id: `b-${Date.now()}`,
        sender: 'bot',
        text: res.answer,
        stats: res.stats,
        items: res.items,
        links: res.links
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-err-${Date.now()}`,
          sender: 'bot',
          text: 'Hiện không kết nối được máy chủ tra cứu. Bạn vui lòng thử lại sau giây lát nhé!'
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleChipClick = (chip: string) => {
    if (chip.includes('YC-...')) {
      setInput('Tra cứu mã YC-');
      setErrorMsg(null);
      setTimeout(() => inputRef.current?.focus(), 30);
      return;
    }
    void sendQuestion(chip);
  };

  const initials = (userName ?? 'ND')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <>
      {/* Nút tròn nổi góc dưới bên phải */}
      {(!open || minimized) && (
        <button
          type="button"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          aria-label="Mở Trợ lý ảo VEYRA"
          className="fixed bottom-4 right-4 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white shadow-lg shadow-emerald-700/30 flex items-center justify-center transition-transform hover:scale-105"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center border-2 border-white">
            1
          </span>
        </button>
      )}

      {/* Cửa sổ hội thoại Chatbot */}
      {open && !minimized && (
        <div className="fixed inset-x-3 bottom-3 sm:inset-auto sm:bottom-5 sm:right-5 z-50 sm:w-[370px] h-[75vh] sm:h-[520px] max-h-[85vh] rounded-2xl bg-white border border-emerald-200 shadow-2xl flex flex-col overflow-hidden">
          {/* Header xanh lá đậm theo mẫu VEYRA */}
          <div className="bg-gradient-to-r from-[#047857] to-[#059669] text-white px-4 py-3 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-10 h-10 rounded-full bg-white text-[#047857] flex items-center justify-center shadow-sm shrink-0">
                <Bot className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <div className="font-bold text-sm leading-tight truncate">VEYRA – Trợ lý ảo thông minh</div>
                <div className="text-[11px] text-emerald-100 truncate">Luôn đồng hành, hỗ trợ bạn 24/7</div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMinimized(true)}
                title="Thu nhỏ"
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setMinimized(false);
                }}
                title="Đóng"
                className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Khu vực hội thoại */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8FAFC]">
            {/* Lời chào mặc định + Quick Chips */}
            <div className="flex items-start gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#047857] flex items-center justify-center shrink-0 mt-0.5">
                <Bot className="w-4 h-4" />
              </div>
              <div className="flex-1 space-y-2.5">
                <div className="bg-[#EEF6FF] border border-blue-100 text-slate-800 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-xs leading-relaxed shadow-sm">
                  Xin chào bạn! 👋
                  <br />
                  Tôi là VEYRA – trợ lý ảo của hệ thống.
                  <br />
                  Bạn cần tôi hỗ trợ gì hôm nay?
                </div>

                {/* Nút gợi ý nhanh 2x2 */}
                <div className="grid grid-cols-2 gap-2">
                  {suggestions.slice(0, 4).map((chip) => {
                    const ChipIcon = pickChipIcon(chip);
                    return (
                      <button
                        key={chip}
                        type="button"
                        disabled={loading}
                        onClick={() => handleChipClick(chip)}
                        className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] border border-emerald-200 text-left text-[11.5px] font-semibold text-[#065F46] transition-colors shadow-xs disabled:opacity-60"
                      >
                        <ChipIcon className="w-4 h-4 text-[#059669] shrink-0" />
                        <span className="leading-snug line-clamp-2">{chip}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Danh sách tin nhắn */}
            {messages.map((msg) =>
              msg.sender === 'user' ? (
                <div key={msg.id} className="flex items-end justify-end gap-2">
                  <div className="max-w-[78%] rounded-2xl rounded-br-sm bg-[#D1FAE5] text-[#064E3B] px-3.5 py-2 text-xs font-medium leading-relaxed shadow-xs">
                    {msg.text}
                  </div>
                  <div className="w-7 h-7 rounded-full bg-[#0C2B64] text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                    {initials || 'ND'}
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex items-start gap-2">
                  <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#047857] flex items-center justify-center shrink-0 mt-0.5">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white border border-slate-200 px-3.5 py-2.5 text-xs text-slate-800 space-y-2 shadow-sm">
                    <div className="leading-relaxed whitespace-pre-line">{msg.text}</div>

                    {msg.stats && msg.stats.length > 0 && (
                      <ul className="space-y-1 pl-1 text-slate-700">
                        {msg.stats.map((st, idx) => (
                          <li key={idx} className="flex items-start gap-1.5">
                            <span className="text-emerald-600 font-bold">•</span>
                            <span>{st}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.items && msg.items.length > 0 && (
                      <div className="space-y-1.5 pt-1">
                        {msg.items.slice(0, 5).map((item, idx) => (
                          <div
                            key={idx}
                            className="rounded-lg bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="font-semibold text-slate-800 truncate">{item.title}</div>
                              {item.subtitle && <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>}
                            </div>
                            {item.badge && (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#047857] text-[10px] font-bold shrink-0">
                                {item.badge}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {msg.links && msg.links.length > 0 && (
                      <div className="pt-1 flex flex-wrap gap-1.5">
                        {msg.links.map((lk) => (
                          <button
                            key={lk.path + lk.label}
                            type="button"
                            onClick={() => {
                              navigate(lk.path);
                              if (window.innerWidth < 640) setMinimized(true);
                            }}
                            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-full border border-[#10B981] bg-emerald-50/70 hover:bg-emerald-100 text-[#047857] text-xs font-bold transition-colors"
                          >
                            <span>{lk.label}</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {loading && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#047857] flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 animate-pulse" />
                </div>
                <div className="bg-white border border-slate-200 rounded-2xl px-3.5 py-2">Đang tra cứu dữ liệu...</div>
              </div>
            )}
          </div>

          {/* Thanh nhập câu hỏi */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendQuestion(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 shrink-0 space-y-1"
          >
            {errorMsg && <div className="text-[11px] text-red-600 font-medium px-1">{errorMsg}</div>}
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="Nhập câu hỏi của bạn..."
                maxLength={550}
                className="flex-1 min-w-0 rounded-full border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs focus:outline-none focus:border-[#059669] focus:bg-white"
              />
              <button
                type="submit"
                disabled={loading}
                aria-label="Gửi câu hỏi"
                className="w-9 h-9 rounded-full bg-[#059669] hover:bg-[#047857] text-white flex items-center justify-center shrink-0 shadow-sm disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
