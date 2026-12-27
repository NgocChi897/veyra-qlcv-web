import bcrypt from 'bcryptjs';
import { PhamViLich, VaiTroHeThong } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { AppError } from '../../utils/apiResponse';
import { genCode, writeAuditLog } from '../../utils/auditLog';

export async function listUsers() {
  return prisma.nguoiDung.findMany({
    where: { deleted_at: null },
    select: {
      ma_nguoi_dung: true,
      ho_ten: true,
      email: true,
      ma_phong_ban: true,
      chuc_vu: true,
      vai_tro_he_thong: true,
      gio_lam_chuan_ngay: true,
      trang_thai: true,
      phong_ban: { select: { ma_phong_ban: true, ten_phong_ban: true } }
    },
    orderBy: { ma_nguoi_dung: 'asc' }
  });
}

export async function createUserByAdmin(
  adminId: string,
  input: {
    ho_ten: string;
    email: string;
    mat_khau: string;
    ma_phong_ban?: string;
    chuc_vu?: string;
    vai_tro_he_thong: VaiTroHeThong;
    gio_lam_chuan_ngay: number;
  }
) {
  const existed = await prisma.nguoiDung.findUnique({ where: { email: input.email } });
  if (existed) throw new AppError('Email đã tồn tại.', 409, 'EMAIL_EXISTS');

  const mat_khau_hash = await bcrypt.hash(input.mat_khau, 10);
  const created = await prisma.nguoiDung.create({
    data: {
      ma_nguoi_dung: genCode('NV'),
      ho_ten: input.ho_ten,
      email: input.email,
      mat_khau_hash,
      ma_phong_ban: input.ma_phong_ban ?? null,
      chuc_vu: input.chuc_vu ?? null,
      vai_tro_he_thong: input.vai_tro_he_thong,
      gio_lam_chuan_ngay: input.gio_lam_chuan_ngay
    },
    select: { ma_nguoi_dung: true, ho_ten: true, email: true, vai_tro_he_thong: true }
  });

  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Tạo tài khoản & phân quyền (UC05b)',
    bang_tac_dong: 'nguoi_dung',
    ma_ban_ghi: created.ma_nguoi_dung,
    du_lieu_moi: created
  });
  return created;
}

export async function updateUserRole(
  adminId: string,
  targetUserId: string,
  input: { vai_tro_he_thong?: VaiTroHeThong; trang_thai?: 'HOAT_DONG' | 'KHOA' | 'NGHI_VIEC'; ma_phong_ban?: string | null; gio_lam_chuan_ngay?: number }
) {
  const oldUser = await prisma.nguoiDung.findFirst({ where: { ma_nguoi_dung: targetUserId, deleted_at: null } });
  if (!oldUser) throw new AppError('Không tìm thấy nhân sự.', 404, 'USER_NOT_FOUND');

  const updated = await prisma.nguoiDung.update({
    where: { ma_nguoi_dung: targetUserId },
    data: input,
    select: { ma_nguoi_dung: true, ho_ten: true, vai_tro_he_thong: true, trang_thai: true, ma_phong_ban: true }
  });

  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Cập nhật vai trò / trạng thái tài khoản (UC05b)',
    bang_tac_dong: 'nguoi_dung',
    ma_ban_ghi: targetUserId,
    du_lieu_cu: { vai_tro: oldUser.vai_tro_he_thong, trang_thai: oldUser.trang_thai },
    du_lieu_moi: updated
  });
  return updated;
}

export async function listDepartmentsAndWorkTypes() {
  const [phongBans, nhomCongViecs, loaiCongViecs, cauHinhs] = await Promise.all([
    prisma.phongBan.findMany({ where: { deleted_at: null }, orderBy: { ma_phong_ban: 'asc' } }),
    prisma.nhomCongViec.findMany({ where: { deleted_at: null }, orderBy: { ma_nhom: 'asc' } }),
    prisma.loaiCongViec.findMany({ where: { deleted_at: null }, orderBy: { ma_loai: 'asc' } }),
    prisma.cauHinhHeThong.findMany({ orderBy: { ma_cau_hinh: 'asc' } })
  ]);
  const workGroups = nhomCongViecs.map((g) => ({
    ...g,
    loai_cong_viecs: loaiCongViecs.filter((t) => t.ma_nhom === g.ma_nhom)
  }));
  return { phongBans, nhomCongViecs, loaiCongViecs, workGroups, cauHinhs };
}

export async function createWorkGroup(adminId: string, input: { ma_nhom: string; ten_nhom: string }) {
  const existed = await prisma.nhomCongViec.findUnique({ where: { ma_nhom: input.ma_nhom } });
  if (existed) throw new AppError('Mã nhóm công việc đã tồn tại.', 409, 'GROUP_EXISTS');
  const created = await prisma.nhomCongViec.create({ data: input });
  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Thêm nhóm công việc (UC06)',
    bang_tac_dong: 'nhom_cong_viec',
    ma_ban_ghi: created.ma_nhom
  });
  return created;
}

export async function createWorkType(
  adminId: string,
  input: { ma_loai: string; ma_nhom: string; ten_loai: string; dinh_muc_gio_chuan: number }
) {
  const existed = await prisma.loaiCongViec.findUnique({ where: { ma_loai: input.ma_loai } });
  if (existed) throw new AppError('Mã loại công việc đã tồn tại.', 409, 'TYPE_EXISTS');
  const created = await prisma.loaiCongViec.create({ data: input });
  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Thêm loại công việc (UC06)',
    bang_tac_dong: 'loai_cong_viec',
    ma_ban_ghi: created.ma_loai
  });
  return created;
}

export async function deleteWorkType(adminId: string, ma_loai: string) {
  const target = await prisma.loaiCongViec.findFirst({ where: { ma_loai, deleted_at: null } });
  if (!target) throw new AppError('Không tìm thấy loại công việc.', 404, 'TYPE_NOT_FOUND');
  await prisma.loaiCongViec.update({ where: { ma_loai }, data: { deleted_at: new Date() } });
  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Xóa loại công việc (UC06)',
    bang_tac_dong: 'loai_cong_viec',
    ma_ban_ghi: ma_loai
  });
  return { deleted: ma_loai };
}

export async function createDepartment(adminId: string, input: { ma_phong_ban: string; ten_phong_ban: string; ma_phong_ban_cha?: string | null }) {
  const pb = await prisma.phongBan.create({ data: input });
  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Thêm phòng ban (UC06)',
    bang_tac_dong: 'phong_ban',
    ma_ban_ghi: pb.ma_phong_ban
  });
  return pb;
}

export const DEFAULT_ROLE_LABELS: Record<VaiTroHeThong, string> = {
  ADMIN: 'Quản trị Hệ thống',
  LANH_DAO: 'Lãnh đạo',
  DIEU_PHOI: 'Điều phối viên',
  THUC_THI: 'Người thực thi',
  NGUOI_YEU_CAU: 'Người yêu cầu'
};

const ROLE_CONFIG_KEY_MAP: Record<VaiTroHeThong, string> = {
  ADMIN: 'ROLE_LABEL_ADMIN',
  LANH_DAO: 'ROLE_LABEL_LANH_DAO',
  DIEU_PHOI: 'ROLE_LABEL_DIEU_PHOI',
  THUC_THI: 'ROLE_LABEL_THUC_THI',
  NGUOI_YEU_CAU: 'ROLE_LABEL_NGUOI_YEU_CAU'
};

export async function getRoleLabels(): Promise<Record<VaiTroHeThong, string>> {
  const keys = Object.values(ROLE_CONFIG_KEY_MAP);
  const rows = await prisma.cauHinhHeThong.findMany({
    where: { ma_cau_hinh: { in: keys } }
  });
  const byKey = new Map(rows.map((r) => [r.ma_cau_hinh, r.gia_tri]));
  return {
    ADMIN: byKey.get(ROLE_CONFIG_KEY_MAP.ADMIN) || DEFAULT_ROLE_LABELS.ADMIN,
    LANH_DAO: byKey.get(ROLE_CONFIG_KEY_MAP.LANH_DAO) || DEFAULT_ROLE_LABELS.LANH_DAO,
    DIEU_PHOI: byKey.get(ROLE_CONFIG_KEY_MAP.DIEU_PHOI) || DEFAULT_ROLE_LABELS.DIEU_PHOI,
    THUC_THI: byKey.get(ROLE_CONFIG_KEY_MAP.THUC_THI) || DEFAULT_ROLE_LABELS.THUC_THI,
    NGUOI_YEU_CAU: byKey.get(ROLE_CONFIG_KEY_MAP.NGUOI_YEU_CAU) || DEFAULT_ROLE_LABELS.NGUOI_YEU_CAU
  };
}

export async function updateRoleLabels(
  adminId: string,
  labels: Record<VaiTroHeThong, string>
): Promise<Record<VaiTroHeThong, string>> {
  const entries = (Object.keys(ROLE_CONFIG_KEY_MAP) as VaiTroHeThong[]).map((role) => ({
    role,
    key: ROLE_CONFIG_KEY_MAP[role],
    val: labels[role].trim()
  }));

  await prisma.$transaction(
    entries.map((e) =>
      prisma.cauHinhHeThong.upsert({
        where: { ma_cau_hinh: e.key },
        update: { gia_tri: e.val },
        create: {
          ma_cau_hinh: e.key,
          ten_tham_so: `Tên hiển thị vai trò ${e.role}`,
          gia_tri: e.val,
          kieu_du_lieu: 'STRING',
          mo_ta: 'Tên hiển thị tùy chỉnh theo đơn vị sử dụng'
        }
      })
    )
  );

  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Cập nhật tên hiển thị vai trò theo đơn vị',
    bang_tac_dong: 'cau_hinh_he_thong',
    ma_ban_ghi: 'ROLE_LABELS',
    du_lieu_moi: labels
  });

  return getRoleLabels();
}

export async function updateConfigValue(adminId: string, maCauHinh: string, giaTri: string) {
  const updated = await prisma.cauHinhHeThong.update({
    where: { ma_cau_hinh: maCauHinh },
    data: { gia_tri: giaTri }
  });
  await writeAuditLog({
    ma_nguoi_dung: adminId,
    vai_tro: 'ADMIN',
    hanh_dong: 'Cập nhật cấu hình hệ thống (UC07)',
    bang_tac_dong: 'cau_hinh_he_thong',
    ma_ban_ghi: maCauHinh,
    du_lieu_moi: { gia_tri: giaTri }
  });
  return updated;
}

export async function createSchedule(
  actor: { ma_nguoi_dung: string; vai_tro_he_thong: VaiTroHeThong },
  input: {
    pham_vi: PhamViLich;
    ma_nguoi_dung?: string | null;
    loai_ngay: 'NGHI_LE' | 'NGHI_PHEP' | 'CONG_TAC' | 'TANG_CA';
    tu_ngay: string;
    den_ngay: string;
    gio_dieu_chinh_ngay: number;
    ghi_chu?: string;
  }
) {
  const tuNgay = new Date(input.tu_ngay);
  const denNgay = new Date(input.den_ngay);
  if (isNaN(tuNgay.getTime()) || isNaN(denNgay.getTime()) || denNgay < tuNgay) {
    throw new AppError('Khoảng ngày lịch làm việc không hợp lệ.', 400, 'INVALID_DATE_RANGE');
  }

  if (input.pham_vi === PhamViLich.TOAN_CONG_TY && actor.vai_tro_he_thong !== VaiTroHeThong.ADMIN && actor.vai_tro_he_thong !== VaiTroHeThong.DIEU_PHOI) {
    throw new AppError('Chỉ Quản trị hoặc Điều phối viên được tạo lịch toàn đơn vị.', 403, 'FORBIDDEN');
  }

  const targetUser = input.pham_vi === PhamViLich.TOAN_CONG_TY ? null : (input.ma_nguoi_dung || actor.ma_nguoi_dung);
  if (actor.vai_tro_he_thong === VaiTroHeThong.THUC_THI && targetUser !== actor.ma_nguoi_dung) {
    throw new AppError('Người thực thi chỉ được đăng ký lịch nghỉ phép/tăng ca cho chính mình.', 403, 'FORBIDDEN');
  }

  return prisma.lichLamViecNgayNghi.create({
    data: {
      ma_lich: genCode('LICH'),
      pham_vi: input.pham_vi,
      ma_nguoi_dung: targetUser,
      loai_ngay: input.loai_ngay,
      tu_ngay: tuNgay,
      den_ngay: denNgay,
      gio_dieu_chinh_ngay: input.pham_vi === PhamViLich.TOAN_CONG_TY ? 0 : input.gio_dieu_chinh_ngay,
      ghi_chu: input.ghi_chu ?? null
    }
  });
}

export async function listSchedules() {
  return prisma.lichLamViecNgayNghi.findMany({
    where: { deleted_at: null },
    include: {
      nguoi_dung: { select: { ma_nguoi_dung: true, ho_ten: true, email: true } }
    },
    orderBy: { tu_ngay: 'desc' }
  });
}

export async function deleteSchedule(
  actor: { ma_nguoi_dung: string; vai_tro_he_thong: VaiTroHeThong },
  ma_lich: string
) {
  const existing = await prisma.lichLamViecNgayNghi.findFirst({
    where: { ma_lich, deleted_at: null }
  });
  if (!existing) {
    throw new AppError('Không tìm thấy lịch làm việc/ngày nghỉ.', 404, 'SCHEDULE_NOT_FOUND');
  }
  if (
    actor.vai_tro_he_thong === VaiTroHeThong.THUC_THI &&
    existing.ma_nguoi_dung !== actor.ma_nguoi_dung
  ) {
    throw new AppError('Bạn chỉ có thể xóa lịch cá nhân của chính mình.', 403, 'FORBIDDEN');
  }
  return prisma.lichLamViecNgayNghi.update({
    where: { ma_lich },
    data: { deleted_at: new Date() }
  });
}