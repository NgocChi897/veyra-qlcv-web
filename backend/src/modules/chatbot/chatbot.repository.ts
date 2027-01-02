import { randomUUID } from 'crypto';
import { prisma } from '../../config/prisma';

export const chatbotRepository = {
  async findRequestByCode(code: string) {
    return prisma.yeuCauCongViec.findFirst({
      where: {
        ma_yeu_cau: code.toUpperCase(),
        deleted_at: null
      },
      select: {
        ma_yeu_cau: true,
        tieu_de: true,
        trang_thai: true,
        muc_do_uu_tien: true,
        deadline_mong_muon: true,
        ngay_tao: true,
        loai_cong_viec: { select: { ten_loai: true, dinh_muc_gio_chuan: true } },
        cong_viecs: {
          where: { deleted_at: null },
          select: {
            ma_cong_viec: true,
            ten_cong_viec: true,
            trang_thai: true,
            phan_tram_hoan_thanh: true,
            deadline: true
          },
          take: 3
        }
      }
    });
  },

  async findPendingRequests(limit = 5) {
    return prisma.yeuCauCongViec.findMany({
      where: {
        deleted_at: null,
        trang_thai: 'CHO_TIEP_NHAN'
      },
      orderBy: { ngay_tao: 'desc' },
      take: limit,
      select: {
        ma_yeu_cau: true,
        tieu_de: true,
        muc_do_uu_tien: true,
        ngay_tao: true
      }
    });
  },

  async findSlaCatalog(limit = 6) {
    return prisma.loaiCongViec.findMany({
      where: { deleted_at: null, trang_thai: true },
      orderBy: { dinh_muc_gio_chuan: 'asc' },
      take: limit,
      select: {
        ten_loai: true,
        dinh_muc_gio_chuan: true
      }
    });
  },

  async findMyTasks(userId: string) {
    return prisma.phanCong.findMany({
      where: {
        ma_nguoi_dung: userId,
        deleted_at: null,
        trang_thai_nhan_viec: { in: ['CHO_XAC_NHAN', 'DA_NHAN_VIEC'] },
        cong_viec: { deleted_at: null, trang_thai: { not: 'DA_HUY' } }
      },
      orderBy: { cong_viec: { deadline: 'asc' } },
      select: {
        vai_tro_trong_task: true,
        trang_thai_nhan_viec: true,
        cong_viec: {
          select: {
            ma_cong_viec: true,
            ten_cong_viec: true,
            trang_thai: true,
            phan_tram_hoan_thanh: true,
            deadline: true,
            du_an: { select: { ten_du_an: true } }
          }
        }
      }
    });
  },

  async findMyLeaves(userId: string) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return prisma.lichLamViecNgayNghi.findMany({
      where: {
        deleted_at: null,
        OR: [{ ma_nguoi_dung: userId }, { pham_vi: 'TOAN_CONG_TY' }],
        den_ngay: { gte: today }
      },
      orderBy: { tu_ngay: 'asc' },
      take: 5,
      select: {
        tu_ngay: true,
        den_ngay: true,
        loai_ngay: true,
        pham_vi: true,
        gio_dieu_chinh_ngay: true,
        ghi_chu: true
      }
    });
  },

  async findProjectsWithTasks(keyword?: string) {
    return prisma.duAn.findMany({
      where: {
        deleted_at: null,
        ...(keyword ? { ten_du_an: { contains: keyword } } : {})
      },
      orderBy: { created_at: 'desc' },
      take: 10,
      select: {
        ma_du_an: true,
        ten_du_an: true,
        trang_thai: true,
        cong_viecs: {
          where: { deleted_at: null, trang_thai: { not: 'DA_HUY' } },
          select: {
            ma_cong_viec: true,
            trang_thai: true,
            deadline: true,
            phan_tram_hoan_thanh: true
          }
        }
      }
    });
  },

  async findTeamWorkload() {
    return prisma.nguoiDung.findMany({
      where: { deleted_at: null, trang_thai: 'HOAT_DONG', vai_tro_he_thong: { not: 'NGUOI_YEU_CAU' } },
      select: {
        ma_nguoi_dung: true,
        ho_ten: true,
        vai_tro_he_thong: true,
        gio_lam_chuan_ngay: true,
        phan_congs_nhan: {
          where: {
            deleted_at: null,
            trang_thai_nhan_viec: { in: ['CHO_XAC_NHAN', 'DA_NHAN_VIEC'] },
            cong_viec: {
              deleted_at: null,
              trang_thai: { notIn: ['HOAN_THANH', 'DA_HUY'] }
            }
          },
          select: {
            gio_phan_bo: true,
            cong_viec: { select: { ma_cong_viec: true, ten_cong_viec: true } }
          }
        }
      }
    });
  },

  async findOpenSlaIssues(limit = 5) {
    const [totalOpen, items] = await Promise.all([
      prisma.vanDeDieuPhoi.count({
        where: { deleted_at: null, trang_thai: { in: ['MOI_GHI_NHAN', 'DANG_KHAC_PHUC'] } }
      }),
      prisma.vanDeDieuPhoi.findMany({
        where: { deleted_at: null, trang_thai: { in: ['MOI_GHI_NHAN', 'DANG_KHAC_PHUC'] } },
        orderBy: { thoi_gian_tao: 'desc' },
        take: limit,
        select: {
          ma_dieu_phoi: true,
          loai_van_de: true,
          trang_thai: true,
          muc_do_anh_huong: true,
          cong_viec: { select: { ma_cong_viec: true, ten_cong_viec: true, deadline: true } }
        }
      })
    ]);
    return { totalOpen, items };
  },

  async getSystemSummary() {
    const now = new Date();
    const [tasks, openIssues, pendingRequests] = await Promise.all([
      prisma.congViec.findMany({
        where: { deleted_at: null, trang_thai: { not: 'DA_HUY' } },
        select: { trang_thai: true, deadline: true, phan_tram_hoan_thanh: true }
      }),
      prisma.vanDeDieuPhoi.count({
        where: { deleted_at: null, trang_thai: { in: ['MOI_GHI_NHAN', 'DANG_KHAC_PHUC'] } }
      }),
      prisma.yeuCauCongViec.count({
        where: { deleted_at: null, trang_thai: 'CHO_TIEP_NHAN' }
      })
    ]);

    const totalTasks = tasks.length;
    const completed = tasks.filter((t) => t.trang_thai === 'HOAN_THANH').length;
    const overdue = tasks.filter((t) => t.trang_thai !== 'HOAN_THANH' && t.deadline < now).length;
    const inProgress = tasks.filter((t) => t.trang_thai === 'DANG_THUC_HIEN' || t.trang_thai === 'CHO_KIEM_DUYET').length;
    const avgProgress =
      totalTasks > 0
        ? Math.round((tasks.reduce((acc, t) => acc + t.phan_tram_hoan_thanh, 0) / totalTasks) * 10) / 10
        : 0;

    return { totalTasks, completed, inProgress, overdue, avgProgress, openIssues, pendingRequests };
  },

  async saveHistory(data: {
    ma_nguoi_dung: string | null;
    vai_tro: string;
    cau_hoi: string;
    cau_tra_loi: string;
    che_do: 'AI' | 'FALLBACK';
    cong_cu_da_goi?: string;
  }) {
    try {
      await prisma.lichSuChatbot.create({
        data: {
          ma_lich_su: `CB-${randomUUID().slice(0, 8).toUpperCase()}`,
          ma_nguoi_dung: data.ma_nguoi_dung,
          vai_tro: data.vai_tro,
          cau_hoi: data.cau_hoi,
          cau_tra_loi: data.cau_tra_loi,
          che_do: data.che_do,
          cong_cu_da_goi: data.cong_cu_da_goi ?? null
        }
      });
    } catch {
      // Không làm hỏng luồng trả lời nếu bảng lịch sử tạm thời lỗi
    }
  },

  async getRecentHistory(userId: string, limit = 20) {
    return prisma.lichSuChatbot.findMany({
      where: { ma_nguoi_dung: userId },
      orderBy: { created_at: 'desc' },
      take: limit,
      select: {
        ma_lich_su: true,
        cau_hoi: true,
        cau_tra_loi: true,
        che_do: true,
        created_at: true
      }
    });
  },

  async countActionableForBadge(userId: string, role: string): Promise<{ count: number; reason: string }> {
    const now = new Date();
    const soon = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    if (role === 'ADMIN' || role === 'LANH_DAO' || role === 'DIEU_PHOI') {
      const [pendingReq, openSla] = await Promise.all([
        prisma.yeuCauCongViec.count({
          where: { deleted_at: null, trang_thai: 'CHO_TIEP_NHAN' }
        }),
        prisma.vanDeDieuPhoi.count({
          where: { deleted_at: null, trang_thai: { in: ['MOI_GHI_NHAN', 'DANG_KHAC_PHUC'] } }
        })
      ]);
      return {
        count: pendingReq + openSla,
        reason: `${pendingReq} phiếu chờ duyệt, ${openSla} sự cố SLA đang mở`
      };
    }

    if (role === 'THUC_THI') {
      const myCount = await prisma.phanCong.count({
        where: {
          ma_nguoi_dung: userId,
          deleted_at: null,
          cong_viec: { deleted_at: null, trang_thai: { notIn: ['HOAN_THANH', 'DA_HUY'] } },
          OR: [
            { trang_thai_nhan_viec: 'CHO_XAC_NHAN' },
            { trang_thai_nhan_viec: 'DA_NHAN_VIEC', cong_viec: { deadline: { lte: soon } } }
          ]
        }
      });
      return {
        count: myCount,
        reason: `${myCount} việc chờ nhận hoặc sắp/đã quá hạn`
      };
    }

    const reqCount = await prisma.yeuCauCongViec.count({
      where: {
        ma_nguoi_yeu_cau: userId,
        deleted_at: null,
        trang_thai: { in: ['CAN_BO_SUNG', 'DA_TIEP_NHAN', 'DANG_TRIEN_KHAI'] }
      }
    });
    return {
      count: reqCount,
      reason: `${reqCount} phiếu yêu cầu đang được xử lý`
    };
  }
};
