import { LlmToolDefinition } from '../../adapters/llm.adapter';
import { chatbotRepository } from './chatbot.repository';

export type ChatbotRole = 'ADMIN' | 'LANH_DAO' | 'DIEU_PHOI' | 'THUC_THI' | 'NGUOI_YEU_CAU' | 'KHACH';

export interface ChatbotActor {
  ma_nguoi_dung: string | null;
  vai_tro: ChatbotRole;
}

export interface ChatbotItem {
  title: string;
  subtitle?: string;
  badge?: string;
}

export interface ChatbotLink {
  label: string;
  path: string;
}

export interface ChatbotToolOutput {
  answer: string;
  stats?: string[];
  items?: ChatbotItem[];
  links?: ChatbotLink[];
  toolUsed: string;
}

const MANAGER_ROLES: ChatbotRole[] = ['ADMIN', 'LANH_DAO', 'DIEU_PHOI'];
const INTERNAL_ROLES: ChatbotRole[] = ['ADMIN', 'LANH_DAO', 'DIEU_PHOI', 'THUC_THI'];

const STATUS_LABELS: Record<string, string> = {
  CHO_TIEP_NHAN: 'Chờ tiếp nhận',
  CAN_BO_SUNG: 'Cần bổ sung',
  DA_TIEP_NHAN: 'Đã tiếp nhận',
  DANG_TRIEN_KHAI: 'Đang triển khai',
  DANG_THUC_HIEN: 'Đang thực hiện',
  HOAN_THANH: 'Hoàn thành',
  TU_CHOI: 'Từ chối',
  DA_HUY: 'Đã hủy',
  MOI_TAO: 'Mới tạo',
  DA_GIAO: 'Đã giao',
  CHO_KIEM_DUYET: 'Chờ kiểm duyệt'
};

export function isManagerRole(role: ChatbotRole): boolean {
  return MANAGER_ROLES.includes(role);
}

export function isInternalRole(role: ChatbotRole): boolean {
  return INTERNAL_ROLES.includes(role);
}

export function getAllowedToolDefinitions(role: ChatbotRole): LlmToolDefinition[] {
  const common: LlmToolDefinition[] = [
    {
      name: 'getRequestStatus',
      description: 'Tra cứu tiến độ phiếu yêu cầu theo mã phiếu dạng YC-...',
      parameters: {
        type: 'object',
        properties: {
          code: { type: 'string', description: 'Mã phiếu yêu cầu, ví dụ YC-123ABC' }
        },
        required: ['code']
      }
    },
    {
      name: 'getSlaGuide',
      description: 'Giải thích thời gian xử lý chuẩn SLA và các mốc tiếp nhận, xử lý, hoàn thành.',
      parameters: { type: 'object', properties: {} }
    }
  ];

  if (!isInternalRole(role)) {
    return common;
  }

  const staffTools: LlmToolDefinition[] = [
    ...common,
    {
      name: 'getMyTasks',
      description: 'Tra cứu công việc cần làm, sắp đến hạn hoặc quá hạn của chính người dùng đang đăng nhập.',
      parameters: {
        type: 'object',
        properties: {
          filter: { type: 'string', enum: ['ALL', 'UPCOMING', 'OVERDUE'] }
        }
      }
    },
    {
      name: 'getMyLeaves',
      description: 'Tra cứu lịch nghỉ phép, công tác hoặc ngày nghỉ lễ sắp tới của chính người dùng.',
      parameters: { type: 'object', properties: {} }
    }
  ];

  if (!isManagerRole(role)) {
    return staffTools;
  }

  return [
    ...staffTools,
    {
      name: 'getProjectProgress',
      description: 'Tra cứu tiến độ các dự án đang triển khai hoặc lọc theo tên dự án.',
      parameters: {
        type: 'object',
        properties: {
          keyword: { type: 'string', description: 'Từ khóa tên dự án (không bắt buộc)' }
        }
      }
    },
    {
      name: 'getTeamWorkload',
      description: 'Tra cứu khối lượng công việc, giờ phân bổ và phát hiện nhân sự quá tải.',
      parameters: { type: 'object', properties: {} }
    },
    {
      name: 'getSlaIssues',
      description: 'Tra cứu danh sách các sự cố SLA (chậm tiến độ, quá tải, vướng mắc) đang mở.',
      parameters: { type: 'object', properties: {} }
    },
    {
      name: 'getPendingRequests',
      description: 'Tra cứu danh sách các phiếu yêu cầu đang chờ tiếp nhận và thẩm định.',
      parameters: { type: 'object', properties: {} }
    },
    {
      name: 'getDashboardSummary',
      description: 'Tổng hợp số liệu KPI tổng quan toàn hệ thống (tổng việc, hoàn thành, quá hạn, tiến độ TB).',
      parameters: { type: 'object', properties: {} }
    }
  ];
}

export async function executeChatbotTool(
  toolName: string,
  args: Record<string, unknown>,
  actor: ChatbotActor
): Promise<ChatbotToolOutput> {
  const allowedNames = new Set(getAllowedToolDefinitions(actor.vai_tro).map((t) => t.name));

  if (!allowedNames.has(toolName)) {
    return {
      answer:
        'Xin lỗi, bạn chưa được cấp quyền truy cập thông tin này. Tôi có thể hỗ trợ bạn tra cứu các thông tin thuộc phạm vi tài khoản của mình.',
      toolUsed: 'permission_denied'
    };
  }

  switch (toolName) {
    case 'getRequestStatus': {
      const rawCode = String(args.code ?? '').trim().toUpperCase();
      if (!rawCode || !rawCode.startsWith('YC-')) {
        return {
          answer: 'Không tìm thấy phiếu yêu cầu tương ứng. Vui lòng kiểm tra lại mã phiếu YC-... nhé!',
          links: actor.vai_tro === 'KHACH' ? undefined : [{ label: 'Mở Tiếp nhận Yêu cầu', path: '/requests' }],
          toolUsed: 'getRequestStatus'
        };
      }
      const reqItem = await chatbotRepository.findRequestByCode(rawCode);
      if (!reqItem) {
        return {
          answer: `Không tìm thấy phiếu yêu cầu ${rawCode}. Vui lòng kiểm tra lại mã phiếu YC-... nhé!`,
          toolUsed: 'getRequestStatus'
        };
      }

      const linkedTasks = reqItem.cong_viecs;
      const avgPct =
        linkedTasks.length > 0
          ? Math.round(linkedTasks.reduce((s, t) => s + t.phan_tram_hoan_thanh, 0) / linkedTasks.length)
          : reqItem.trang_thai === 'HOAN_THANH'
            ? 100
            : 0;

      const stats = [
        `Mã phiếu: ${reqItem.ma_yeu_cau}`,
        `Trạng thái: ${STATUS_LABELS[reqItem.trang_thai] ?? reqItem.trang_thai}`,
        `Loại yêu cầu: ${reqItem.loai_cong_viec.ten_loai} (SLA chuẩn ${reqItem.loai_cong_viec.dinh_muc_gio_chuan}h)`,
        `Tiến độ xử lý: ${avgPct}%`
      ];

      return {
        answer: `Thông tin phiếu yêu cầu "${reqItem.tieu_de}":`,
        stats,
        links:
          actor.vai_tro === 'KHACH'
            ? [{ label: 'Tra cứu trên Cổng Khách hàng', path: '/portal' }]
            : [{ label: 'Mở xem chi tiết', path: '/requests' }],
        toolUsed: 'getRequestStatus'
      };
    }

    case 'getSlaGuide': {
      const catalog = await chatbotRepository.findSlaCatalog(6);
      const items: ChatbotItem[] = catalog.map((c) => ({
        title: c.ten_loai,
        badge: `SLA ${c.dinh_muc_gio_chuan} giờ`
      }));
      return {
        answer:
          'Thời gian xử lý SLA được tính theo ngày làm việc chuẩn (8 giờ/ngày, trừ Thứ 7, Chủ nhật và ngày nghỉ lễ) dựa trên từng loại công việc. Quy trình gồm 3 mốc: Tiếp nhận thẩm định -> Phân công & thực hiện -> Nghiệm thu hoàn thành.',
        items,
        links: actor.vai_tro === 'KHACH' ? [{ label: 'Xem hướng dẫn SLA', path: '/portal' }] : undefined,
        toolUsed: 'getSlaGuide'
      };
    }

    case 'getMyTasks': {
      if (!actor.ma_nguoi_dung) {
        return {
          answer: 'Bạn vui lòng đăng nhập để tra cứu công việc cá nhân nhé!',
          toolUsed: 'getMyTasks'
        };
      }
      const rows = await chatbotRepository.findMyTasks(actor.ma_nguoi_dung);
      const now = new Date();
      const soon = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
      const filter = String(args.filter ?? 'ALL').toUpperCase();

      const active = rows.filter((r) => r.cong_viec.trang_thai !== 'HOAN_THANH');
      const completed = rows.filter((r) => r.cong_viec.trang_thai === 'HOAN_THANH');
      const overdue = active.filter((r) => r.cong_viec.deadline < now);
      const upcoming = active.filter((r) => r.cong_viec.deadline >= now && r.cong_viec.deadline <= soon);

      const chosen =
        filter === 'OVERDUE' ? overdue : filter === 'UPCOMING' ? upcoming : active.length > 0 ? active : rows;

      if (rows.length === 0) {
        return {
          answer: 'Hiện tại bạn chưa có công việc nào được giao trong hệ thống.',
          links: [{ label: 'Mở Không gian Thực thi', path: '/workspace' }],
          toolUsed: 'getMyTasks'
        };
      }

      const items: ChatbotItem[] = chosen.slice(0, 5).map((r) => ({
        title: r.cong_viec.ten_cong_viec,
        subtitle: `Hạn: ${r.cong_viec.deadline.toISOString().slice(0, 10)} • ${r.cong_viec.du_an?.ten_du_an ?? 'Độc lập'}`,
        badge: `${r.cong_viec.phan_tram_hoan_thanh}%`
      }));

      const titlePrefix =
        filter === 'OVERDUE'
          ? `Bạn hiện có ${overdue.length} công việc quá hạn:`
          : filter === 'UPCOMING'
            ? `Bạn hiện có ${upcoming.length} công việc sắp đến hạn (trong 2 ngày tới):`
            : 'Tổng hợp công việc cá nhân của bạn:';

      return {
        answer: titlePrefix,
        stats: [
          `Tổng được giao: ${rows.length}`,
          `Đã hoàn thành: ${completed.length}`,
          `Đang thực hiện / chờ xử lý: ${active.length}`,
          `Quá hạn: ${overdue.length}`
        ],
        items,
        links: [{ label: 'Mở xem chi tiết', path: '/workspace' }],
        toolUsed: 'getMyTasks'
      };
    }

    case 'getMyLeaves': {
      if (!actor.ma_nguoi_dung) {
        return { answer: 'Bạn vui lòng đăng nhập để tra cứu lịch nghỉ cá nhân.', toolUsed: 'getMyLeaves' };
      }
      const leaves = await chatbotRepository.findMyLeaves(actor.ma_nguoi_dung);
      if (leaves.length === 0) {
        return {
          answer: 'Hiện tại chưa ghi nhận lịch nghỉ cá nhân hoặc ngày nghỉ lễ sắp tới nào của bạn.',
          links: [{ label: 'Mở Hồ sơ cá nhân', path: '/profile' }],
          toolUsed: 'getMyLeaves'
        };
      }
      return {
        answer: 'Danh sách lịch nghỉ sắp tới của bạn:',
        items: leaves.map((l) => ({
          title: `${l.tu_ngay.toISOString().slice(0, 10)} → ${l.den_ngay.toISOString().slice(0, 10)}`,
          subtitle: l.ghi_chu || (l.pham_vi === 'TOAN_CONG_TY' ? 'Ngày nghỉ chung hệ thống' : 'Lịch cá nhân'),
          badge: l.loai_ngay
        })),
        links: [{ label: 'Mở Hồ sơ cá nhân', path: '/profile' }],
        toolUsed: 'getMyLeaves'
      };
    }

    case 'getProjectProgress': {
      const keyword = typeof args.keyword === 'string' && args.keyword.trim() ? args.keyword.trim() : undefined;
      const projects = await chatbotRepository.findProjectsWithTasks(keyword);
      if (projects.length === 0) {
        return {
          answer: 'Hiện tại chưa tìm thấy dự án nào phù hợp với yêu cầu của bạn.',
          links: [{ label: 'Mở Kế hoạch & Gantt', path: '/planning' }],
          toolUsed: 'getProjectProgress'
        };
      }

      const now = new Date();
      if (keyword && projects.length === 1) {
        const p = projects[0];
        const total = p.cong_viecs.length;
        const done = p.cong_viecs.filter((t) => t.trang_thai === 'HOAN_THANH').length;
        const overdue = p.cong_viecs.filter((t) => t.trang_thai !== 'HOAN_THANH' && t.deadline < now).length;
        const inProg = Math.max(0, total - done - overdue);
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return {
          answer: `Dự án "${p.ten_du_an}" hiện có:`,
          stats: [
            `Tổng số công việc: ${total}`,
            `Đã hoàn thành: ${done} (${pct}%)`,
            `Đang thực hiện: ${inProg}`,
            `Quá hạn: ${overdue}`
          ],
          links: [{ label: 'Mở xem chi tiết', path: '/planning' }],
          toolUsed: 'getProjectProgress'
        };
      }

      const items: ChatbotItem[] = projects.slice(0, 5).map((p) => {
        const total = p.cong_viecs.length;
        const done = p.cong_viecs.filter((t) => t.trang_thai === 'HOAN_THANH').length;
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        return {
          title: p.ten_du_an,
          subtitle: `${done}/${total} công việc hoàn thành`,
          badge: `${pct}%`
        };
      });

      return {
        answer: `Tổng hợp tiến độ ${projects.length} dự án hiện có:`,
        items,
        links: [{ label: 'Mở xem chi tiết', path: '/planning' }],
        toolUsed: 'getProjectProgress'
      };
    }

    case 'getTeamWorkload': {
      const users = await chatbotRepository.findTeamWorkload();
      const ranked = users
        .map((u) => {
          const totalHours = u.phan_congs_nhan.reduce((s, p) => s + p.gio_phan_bo, 0);
          const taskCount = u.phan_congs_nhan.length;
          return { ho_ten: u.ho_ten, totalHours, taskCount, gio_chuan: u.gio_lam_chuan_ngay };
        })
        .sort((a, b) => b.totalHours - a.totalHours);

      const overloaded = ranked.filter((u) => u.totalHours > u.gio_chuan * 5);
      return {
        answer: `Tổng hợp khối lượng công việc của ${ranked.length} nhân sự đang hoạt động (có ${overloaded.length} nhân sự tải cao > 40h):`,
        items: ranked.slice(0, 5).map((u) => ({
          title: u.ho_ten,
          subtitle: `${u.taskCount} đầu việc đang gánh`,
          badge: `${u.totalHours}h`
        })),
        links: [{ label: 'Mở Giao việc RACI', path: '/assignments' }],
        toolUsed: 'getTeamWorkload'
      };
    }

    case 'getSlaIssues': {
      const { totalOpen, items } = await chatbotRepository.findOpenSlaIssues(5);
      if (totalOpen === 0) {
        return {
          answer: 'Hiện tại không có sự cố SLA nào đang mở trong hệ thống.',
          links: [{ label: 'Mở Điều phối & SLA', path: '/coordination' }],
          toolUsed: 'getSlaIssues'
        };
      }
      return {
        answer: `Hiện có ${totalOpen} sự cố SLA đang mở cần theo dõi xử lý:`,
        items: items.map((it) => ({
          title: it.cong_viec.ten_cong_viec,
          subtitle: `${it.ma_dieu_phoi} • Hạn: ${it.cong_viec.deadline.toISOString().slice(0, 10)}`,
          badge: it.loai_van_de
        })),
        links: [{ label: 'Mở xem chi tiết', path: '/coordination' }],
        toolUsed: 'getSlaIssues'
      };
    }

    case 'getPendingRequests': {
      const pending = await chatbotRepository.findPendingRequests(5);
      if (pending.length === 0) {
        return {
          answer: 'Hiện tại không có phiếu yêu cầu nào đang chờ tiếp nhận.',
          links: [{ label: 'Mở Tiếp nhận Yêu cầu', path: '/requests' }],
          toolUsed: 'getPendingRequests'
        };
      }
      return {
        answer: `Danh sách phiếu yêu cầu đang chờ thẩm định (${pending.length} phiếu mới nhất):`,
        items: pending.map((r) => ({
          title: r.tieu_de,
          subtitle: `${r.ma_yeu_cau} • Tạo ngày ${r.ngay_tao.toISOString().slice(0, 10)}`,
          badge: r.muc_do_uu_tien
        })),
        links: [{ label: 'Mở xem chi tiết', path: '/requests' }],
        toolUsed: 'getPendingRequests'
      };
    }

    case 'getDashboardSummary': {
      const summary = await chatbotRepository.getSystemSummary();
      return {
        answer: 'Tổng hợp số liệu vận hành toàn hệ thống VEYRA:',
        stats: [
          `Tổng số công việc: ${summary.totalTasks}`,
          `Đã hoàn thành: ${summary.completed}`,
          `Đang thực hiện / chờ duyệt: ${summary.inProgress}`,
          `Quá hạn: ${summary.overdue}`,
          `Tiến độ trung bình: ${summary.avgProgress}%`,
          `Sự cố SLA đang mở: ${summary.openIssues} • Yêu cầu chờ duyệt: ${summary.pendingRequests}`
        ],
        links: [{ label: 'Mở xem chi tiết', path: '/' }],
        toolUsed: 'getDashboardSummary'
      };
    }

    default:
      return {
        answer:
          'Xin lỗi, tôi hiện chỉ hỗ trợ các nội dung liên quan đến quản lý công việc, dự án, yêu cầu và SLA trên hệ thống VEYRA.',
        toolUsed: 'out_of_scope'
      };
  }
}
