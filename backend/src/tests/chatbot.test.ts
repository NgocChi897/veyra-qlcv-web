import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';
import { chatbotRepository } from '../modules/chatbot/chatbot.repository';
import { chatbotService } from '../modules/chatbot/chatbot.service';
import * as llmAdapter from '../adapters/llm.adapter';

describe('Chatbot Trợ lý VEYRA & Fallback Pattern', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('trả về lỗi 400 rõ ràng khi gửi câu hỏi rỗng hoặc quá 500 ký tự trên /public-ask', async () => {
    const emptyRes = await request(app).post('/api/v1/chatbot/public-ask').send({ question: '   ' });
    expect(emptyRes.status).toBe(400);

    const longRes = await request(app)
      .post('/api/v1/chatbot/public-ask')
      .send({ question: 'a'.repeat(501) });
    expect(longRes.status).toBe(400);
  });

  it('tự động chuyển sang FALLBACK khi AI gặp lỗi 429 hết token và vẫn trả dữ liệu thật', async () => {
    vi.spyOn(llmAdapter, 'pickChatbotToolWithLlm').mockRejectedValue(new Error('LLM_HTTP_429'));
    vi.spyOn(chatbotRepository, 'saveHistory').mockResolvedValue(undefined);
    vi.spyOn(chatbotRepository, 'getSystemSummary').mockResolvedValue({
      totalTasks: 12,
      completed: 8,
      inProgress: 3,
      overdue: 1,
      avgProgress: 75,
      openIssues: 2,
      pendingRequests: 1
    });

    const res = await chatbotService.ask('Tổng quan KPI hệ thống', {
      ma_nguoi_dung: 'U-ADMIN',
      vai_tro: 'ADMIN'
    });

    expect(res.mode).toBe('FALLBACK');
    expect(res.toolUsed).toBe('getDashboardSummary');
    expect(res.stats?.some((s) => s.includes('12'))).toBe(true);
    expect(res.links?.[0]?.path).toBe('/');
  });

  it('chặn THUC_THI hỏi khối lượng tải nhân sự toàn đơn vị (RBAC)', async () => {
    vi.spyOn(llmAdapter, 'pickChatbotToolWithLlm').mockRejectedValue(new Error('CHATBOT_NO_API_KEY'));
    vi.spyOn(chatbotRepository, 'saveHistory').mockResolvedValue(undefined);

    const res = await chatbotService.ask('Tuần này ai đang quá tải?', {
      ma_nguoi_dung: 'U-STAFF',
      vai_tro: 'THUC_THI'
    });

    expect(res.mode).toBe('FALLBACK');
    expect(res.toolUsed).toBe('permission_denied');
    expect(res.answer).toContain('chưa được cấp quyền');
  });

  it('từ chối lịch sự khi câu hỏi ngoài phạm vi hệ thống VEYRA', async () => {
    vi.spyOn(llmAdapter, 'pickChatbotToolWithLlm').mockRejectedValue(new Error('CHATBOT_NO_API_KEY'));
    vi.spyOn(chatbotRepository, 'saveHistory').mockResolvedValue(undefined);

    const res = await chatbotService.ask('Thời tiết Cà Mau hôm nay thế nào?', {
      ma_nguoi_dung: 'U-STAFF',
      vai_tro: 'THUC_THI'
    });

    expect(res.toolUsed).toBe('out_of_scope');
    expect(res.answer).toContain('hệ thống VEYRA');
  });

  it('khách /portal chỉ tra cứu được YC-... và bị chặn hỏi việc nội bộ', async () => {
    vi.spyOn(llmAdapter, 'pickChatbotToolWithLlm').mockRejectedValue(new Error('CHATBOT_NO_API_KEY'));
    vi.spyOn(chatbotRepository, 'saveHistory').mockResolvedValue(undefined);
    vi.spyOn(chatbotRepository, 'findRequestByCode').mockResolvedValue({
      ma_yeu_cau: 'YC-TEST01',
      tieu_de: 'Hỗ trợ cài đặt SSL',
      trang_thai: 'DANG_TRIEN_KHAI',
      muc_do_uu_tien: 'CAO',
      deadline_mong_muon: null,
      ngay_tao: new Date(),
      loai_cong_viec: { ten_loai: 'Hỗ trợ kỹ thuật', dinh_muc_gio_chuan: 24 },
      cong_viecs: [
        {
          ma_cong_viec: 'CV-01',
          ten_cong_viec: 'Cài SSL',
          trang_thai: 'DANG_THUC_HIEN',
          phan_tram_hoan_thanh: 60,
          deadline: new Date()
        }
      ]
    });

    const okRes = await request(app)
      .post('/api/v1/chatbot/public-ask')
      .send({ question: 'Tra cứu mã YC-TEST01' });
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.stats.join(' ')).toContain('60%');

    const deniedRes = await request(app)
      .post('/api/v1/chatbot/public-ask')
      .send({ question: 'Ai đang quá tải?' });
    expect(deniedRes.status).toBe(200);
    expect(deniedRes.body.data.toolUsed).toBe('permission_denied');
  });
});
