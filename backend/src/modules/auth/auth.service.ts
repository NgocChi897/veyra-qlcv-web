import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { TrangThaiTaiKhoan, VaiTroHeThong } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../../config/prisma';
import { sendMailAdapter } from '../../adapters/mail.adapter';
import { AppError } from '../../utils/apiResponse';
import { genCode, writeAuditLog } from '../../utils/auditLog';

function hashToken(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

function signAccessToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN as jwt.SignOptions['expiresIn']
  });
}

export async function registerUser(input: {
  ho_ten: string;
  email: string;
  mat_khau: string;
  so_dien_thoai?: string;
}) {
  const existed = await prisma.nguoiDung.findUnique({ where: { email: input.email } });
  if (existed) {
    throw new AppError('Email này đã được đăng ký trong hệ thống.', 409, 'EMAIL_EXISTS');
  }

  const mat_khau_hash = await bcrypt.hash(input.mat_khau, 10);
  const ma_nguoi_dung = genCode('NV');

  const user = await prisma.nguoiDung.create({
    data: {
      ma_nguoi_dung,
      ho_ten: input.ho_ten,
      email: input.email,
      mat_khau_hash,
      so_dien_thoai: input.so_dien_thoai ?? null,
      vai_tro_he_thong: VaiTroHeThong.NGUOI_YEU_CAU
    },
    select: {
      ma_nguoi_dung: true,
      ho_ten: true,
      email: true,
      vai_tro_he_thong: true
    }
  });

  await writeAuditLog({
    ma_nguoi_dung: user.ma_nguoi_dung,
    vai_tro: user.vai_tro_he_thong,
    hanh_dong: 'Đăng ký tài khoản mới (UC01)',
    bang_tac_dong: 'nguoi_dung',
    ma_ban_ghi: user.ma_nguoi_dung
  });

  return user;
}

export async function loginUser(input: { email: string; mat_khau: string }, ip?: string) {
  const user = await prisma.nguoiDung.findFirst({
    where: { email: input.email, deleted_at: null }
  });
  if (!user || !(await bcrypt.compare(input.mat_khau, user.mat_khau_hash))) {
    throw new AppError('Email hoặc mật khẩu không chính xác.', 401, 'INVALID_CREDENTIALS');
  }
  if (user.trang_thai !== TrangThaiTaiKhoan.HOAT_DONG) {
    throw new AppError('Tài khoản của bạn đang bị khóa hoặc đã nghỉ việc.', 403, 'ACCOUNT_LOCKED');
  }

  const accessToken = signAccessToken(user.ma_nguoi_dung);
  const rawRefresh = crypto.randomBytes(32).toString('hex');
  const hanSuDung = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  await prisma.phienDangNhap.create({
    data: {
      ma_phien: genCode('SS'),
      ma_nguoi_dung: user.ma_nguoi_dung,
      refresh_token_hash: hashToken(rawRefresh),
      ip: ip ?? null,
      han_su_dung: hanSuDung
    }
  });

  return {
    accessToken,
    refreshToken: rawRefresh,
    user: {
      ma_nguoi_dung: user.ma_nguoi_dung,
      ho_ten: user.ho_ten,
      email: user.email,
      vai_tro_he_thong: user.vai_tro_he_thong,
      ma_phong_ban: user.ma_phong_ban
    }
  };
}

export async function refreshAccessToken(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) {
    throw new AppError('Phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.', 401, 'REFRESH_TOKEN_MISSING');
  }
  const session = await prisma.phienDangNhap.findFirst({
    where: {
      refresh_token_hash: hashToken(rawRefreshToken),
      han_su_dung: { gt: new Date() }
    },
    include: {
      nguoi_dung: {
        select: {
          ma_nguoi_dung: true,
          ho_ten: true,
          email: true,
          vai_tro_he_thong: true,
          ma_phong_ban: true,
          trang_thai: true,
          deleted_at: true
        }
      }
    }
  });
  if (!session || session.nguoi_dung.deleted_at || session.nguoi_dung.trang_thai !== TrangThaiTaiKhoan.HOAT_DONG) {
    throw new AppError('Phiên làm việc đã hết hạn hoặc tài khoản bị khóa.', 401, 'REFRESH_TOKEN_INVALID');
  }

  const accessToken = signAccessToken(session.nguoi_dung.ma_nguoi_dung);
  return {
    accessToken,
    user: {
      ma_nguoi_dung: session.nguoi_dung.ma_nguoi_dung,
      ho_ten: session.nguoi_dung.ho_ten,
      email: session.nguoi_dung.email,
      vai_tro_he_thong: session.nguoi_dung.vai_tro_he_thong,
      ma_phong_ban: session.nguoi_dung.ma_phong_ban
    }
  };
}

export async function logoutUser(rawRefreshToken: string | undefined) {
  if (!rawRefreshToken) return;
  await prisma.phienDangNhap.deleteMany({
    where: { refresh_token_hash: hashToken(rawRefreshToken) }
  });
}

export async function requestPasswordResetOtp(email: string) {
  const user = await prisma.nguoiDung.findFirst({
    where: { email, deleted_at: null, trang_thai: TrangThaiTaiKhoan.HOAT_DONG }
  });
  if (!user) {
    return { message: 'Nếu email tồn tại trong hệ thống, mã OTP khôi phục đã được gửi.' };
  }
  const otp = String(Math.floor(100000 + Math.random() * 900000));
  await prisma.phienDangNhap.create({
    data: {
      ma_phien: genCode('OTP'),
      ma_nguoi_dung: user.ma_nguoi_dung,
      refresh_token_hash: hashToken(crypto.randomBytes(16).toString('hex')),
      ma_otp_khoi_phuc: otp,
      han_otp: new Date(Date.now() + 10 * 60 * 1000),
      han_su_dung: new Date(Date.now() + 10 * 60 * 1000)
    }
  });

  await sendMailAdapter({
    to: user.email,
    subject: '[VEYRA] Mã OTP khôi phục mật khẩu',
    text: `Xin chào ${user.ho_ten},\n\nMã OTP khôi phục mật khẩu của bạn là: ${otp} (có hiệu lực trong 10 phút).\nNếu bạn không yêu cầu đổi mật khẩu, vui lòng bỏ qua email này.`,
    html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:20px;border:1px solid #e2e8f0;border-radius:12px"><h2 style="color:#0C2B64;margin-top:0">VEYRA — Khôi phục mật khẩu</h2><p>Xin chào <strong>${user.ho_ten}</strong>,</p><p>Mã xác thực OTP của bạn là:</p><div style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#EA580C;background:#FFF7ED;padding:12px 18px;border-radius:8px;display:inline-block">${otp}</div><p style="color:#64748b;font-size:13px;margin-top:16px">Mã có hiệu lực trong <strong>10 phút</strong>. Nếu bạn không yêu cầu đổi mật khẩu, vui lòng bỏ qua thư này.</p></div>`
  });

  return {
    message: 'Nếu email tồn tại trong hệ thống, mã OTP khôi phục đã được gửi (hiệu lực 10 phút).',
    ...(env.NODE_ENV !== 'production' ? { devOtp: otp } : {})
  };
}

export async function resetPasswordWithOtp(input: {
  email: string;
  ma_otp: string;
  mat_khau_moi: string;
}) {
  const user = await prisma.nguoiDung.findFirst({ where: { email: input.email, deleted_at: null } });
  if (!user) throw new AppError('Mã OTP không hợp lệ.', 400, 'INVALID_OTP');

  const session = await prisma.phienDangNhap.findFirst({
    where: {
      ma_nguoi_dung: user.ma_nguoi_dung,
      ma_otp_khoi_phuc: input.ma_otp,
      han_otp: { gt: new Date() }
    },
    orderBy: { created_at: 'desc' }
  });
  if (!session) throw new AppError('Mã OTP không đúng hoặc đã hết hạn.', 400, 'INVALID_OTP');

  const newHash = await bcrypt.hash(input.mat_khau_moi, 10);
  await prisma.$transaction([
    prisma.nguoiDung.update({
      where: { ma_nguoi_dung: user.ma_nguoi_dung },
      data: { mat_khau_hash: newHash }
    }),
    prisma.phienDangNhap.deleteMany({ where: { ma_nguoi_dung: user.ma_nguoi_dung } })
  ]);
  return { message: 'Đặt lại mật khẩu thành công.' };
}

export async function updateMyProfile(
  ma_nguoi_dung: string,
  input: { ho_ten?: string; so_dien_thoai?: string; mat_khau_cu?: string; mat_khau_moi?: string }
) {
  const user = await prisma.nguoiDung.findUnique({ where: { ma_nguoi_dung } });
  if (!user) throw new AppError('Không tìm thấy người dùng.', 404, 'USER_NOT_FOUND');

  let mat_khau_hash = user.mat_khau_hash;
  if (input.mat_khau_moi) {
    if (!input.mat_khau_cu || !(await bcrypt.compare(input.mat_khau_cu, user.mat_khau_hash))) {
      throw new AppError('Mật khẩu cũ không chính xác.', 400, 'WRONG_PASSWORD');
    }
    mat_khau_hash = await bcrypt.hash(input.mat_khau_moi, 10);
  }

  return prisma.nguoiDung.update({
    where: { ma_nguoi_dung },
    data: {
      ho_ten: input.ho_ten ?? user.ho_ten,
      so_dien_thoai: input.so_dien_thoai ?? user.so_dien_thoai,
      mat_khau_hash
    },
    select: {
      ma_nguoi_dung: true,
      ho_ten: true,
      email: true,
      so_dien_thoai: true,
      vai_tro_he_thong: true,
      ma_phong_ban: true
    }
  });
}