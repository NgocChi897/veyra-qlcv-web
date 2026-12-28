import { Prisma } from '@prisma/client';
import { prisma } from '../../config/prisma';

const COMMENT_INCLUDE = {
  nguoi_dung: { select: { ma_nguoi_dung: true, ho_ten: true, vai_tro_he_thong: true } },
  tin_nhan_cha: {
    select: {
      ma_binh_luan: true,
      noi_dung: true,
      ten_tep: true,
      loai_tep: true,
      deleted_at: true,
      nguoi_dung: { select: { ho_ten: true } }
    }
  }
} satisfies Prisma.BinhLuanCongViecInclude;

export const trackingRepository = {
  async findProgressHistory(ma_cong_viec: string) {
    const rows = await prisma.nhatKyTienDo.findMany({
      where: { ma_cong_viec },
      include: {
        nguoi_cap_nhat: { select: { ma_nguoi_dung: true, ho_ten: true } },
        nguoi_duyet: { select: { ma_nguoi_dung: true, ho_ten: true } }
      },
      orderBy: { thoi_gian_cap_nhat: 'desc' }
    });
    if (rows.length === 0) return [];
    const files = await prisma.tepDinhKem.findMany({
      where: {
        loai_doi_tuong: 'TIEN_DO',
        ma_doi_tuong: { in: rows.map((r) => r.ma_cap_nhat) },
        deleted_at: null
      },
      orderBy: { ma_tep: 'desc' }
    });
    const fileMap = new Map<string, string>();
    for (const f of files) {
      if (!fileMap.has(f.ma_doi_tuong)) {
        fileMap.set(f.ma_doi_tuong, f.duong_dan_url);
      }
    }
    return rows.map((r) => ({
      ...r,
      link_minh_chung: fileMap.get(r.ma_cap_nhat) ?? null
    }));
  },

  findTaskComments(ma_cong_viec: string) {
    return prisma.binhLuanCongViec.findMany({
      where: { ma_cong_viec, deleted_at: null },
      include: COMMENT_INCLUDE,
      orderBy: { ngay_tao: 'asc' }
    });
  },

  findTaskExists(ma_cong_viec: string) {
    return prisma.congViec.findFirst({
      where: { ma_cong_viec, deleted_at: null },
      select: { ma_cong_viec: true }
    });
  },

  findCommentById(ma_binh_luan: string) {
    return prisma.binhLuanCongViec.findFirst({
      where: { ma_binh_luan, deleted_at: null },
      include: COMMENT_INCLUDE
    });
  },

  insertTaskComment(data: {
    ma_binh_luan: string;
    ma_cong_viec: string;
    ma_nguoi_dung: string;
    ma_binh_luan_cha?: string | null;
    noi_dung: string;
    tep_dinh_kem_url?: string | null;
    ten_tep?: string | null;
    loai_tep?: string | null;
  }) {
    return prisma.binhLuanCongViec.create({
      data,
      include: COMMENT_INCLUDE
    });
  },

  softDeleteComment(ma_binh_luan: string) {
    return prisma.binhLuanCongViec.update({
      where: { ma_binh_luan },
      data: { deleted_at: new Date(), da_ghim: false },
      include: COMMENT_INCLUDE
    });
  },

  updateCommentPin(ma_binh_luan: string, da_ghim: boolean) {
    return prisma.binhLuanCongViec.update({
      where: { ma_binh_luan },
      data: { da_ghim },
      include: COMMENT_INCLUDE
    });
  },

  updateCommentAck(ma_binh_luan: string, nguoi_xac_nhan: Prisma.InputJsonValue) {
    return prisma.binhLuanCongViec.update({
      where: { ma_binh_luan },
      data: { nguoi_xac_nhan },
      include: COMMENT_INCLUDE
    });
  }
};
