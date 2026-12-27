import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  Camera,
  Eye,
  EyeOff,
  IdCard,
  Lock,
  Mail,
  PenLine,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  User
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useToast } from '../../app/ToastContext';
import { ApiSuccessResponse, apiClient, extractApiErrorMessage } from '../../lib/apiClient';
import type { ScheduleItem } from '../../types/qlcv';

export function ProfilePage() {
  const { user, refreshProfile, getRoleLabel } = useAuth();
  const { pushToast } = useToast();

  const [hoTen, setHoTen] = useState(user?.ho_ten ?? '');
  const [soDienThoai, setSoDienThoai] = useState(user?.so_dien_thoai ?? '');
  const [matKhauCu, setMatKhauCu] = useState('');
  const [matKhauMoi, setMatKhauMoi] = useState('');
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState('');
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [savingInfo, setSavingInfo] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  const [mySchedules, setMySchedules] = useState<ScheduleItem[]>([]);
  const [loaiNgay, setLoaiNgay] = useState<'NGHI_PHEP' | 'CONG_TAC' | 'TANG_CA'>('NGHI_PHEP');
  const [tuNgay, setTuNgay] = useState(() => new Date().toISOString().slice(0, 10));
  const [denNgay, setDenNgay] = useState(() => new Date().toISOString().slice(0, 10));
  const [ghiChuLich, setGhiChuLich] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);

  const isInternal = Boolean(user && user.vai_tro_he_thong !== 'NGUOI_YEU_CAU');

  const loadMySchedules = useCallback(async () => {
    if (!user || user.vai_tro_he_thong === 'NGUOI_YEU_CAU') return;
    try {
      const res = await apiClient.get<ApiSuccessResponse<ScheduleItem[]>>('/catalog/schedules');
      setMySchedules(
        res.data.data.filter(
          (s) => s.pham_vi === 'TOAN_CONG_TY' || s.ma_nguoi_dung === user.ma_nguoi_dung
        )
      );
    } catch {
      // ignore non-critical schedule fetch error
    }
  }, [user]);

  useEffect(() => {
    void loadMySchedules();
  }, [loadMySchedules]);

  const handleCreateMySchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingSchedule(true);
    try {
      await apiClient.post('/catalog/schedules', {
        pham_vi: 'CA_NHAN',
        ma_nguoi_dung: user.ma_nguoi_dung,
        loai_ngay: loaiNgay,
        tu_ngay: tuNgay,
        den_ngay: denNgay,
        gio_dieu_chinh_ngay: loaiNgay === 'TANG_CA' ? 2 : -8,
        ghi_chu: ghiChuLich.trim() || null
      });
      pushToast('Đã đăng ký lịch cá nhân thành công', 'success');
      setGhiChuLich('');
      void loadMySchedules();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDeleteMySchedule = async (maLich: string) => {
    try {
      await apiClient.delete(`/catalog/schedules/${maLich}`);
      pushToast('Đã xóa lịch cá nhân', 'info');
      void loadMySchedules();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const initials = (user?.ho_ten ?? 'U')
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((s) => s[0]?.toUpperCase() ?? '')
    .join('');

  const handleSaveInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingInfo(true);
    try {
      await apiClient.patch('/auth/me', {
        ho_ten: hoTen,
        so_dien_thoai: soDienThoai || undefined
      });
      await refreshProfile();
      pushToast('Đã cập nhật thông tin cá nhân', 'success');
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (matKhauMoi !== xacNhanMatKhau) {
      pushToast('Xác nhận mật khẩu mới không khớp', 'error');
      return;
    }
    setSavingPass(true);
    try {
      await apiClient.patch('/auth/me', {
        mat_khau_cu: matKhauCu,
        mat_khau_moi: matKhauMoi
      });
      pushToast('Đã đổi mật khẩu thành công', 'success');
      setMatKhauCu('');
      setMatKhauMoi('');
      setXacNhanMatKhau('');
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const isActive = (user?.trang_thai ?? 'HOAT_DONG') === 'HOAT_DONG';

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Top Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-blue-100 bg-[#E6F1FF] min-h-[140px] sm:min-h-[168px] flex items-center shadow-sm">
        <img
          src="/veyra-profile-banner.jpg"
          alt="Hồ sơ cá nhân VEYRA"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-right"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#F2F8FF]/95 via-[#EAF3FF]/82 to-transparent" />

        <div className="relative z-10 px-6 sm:px-8 py-6 flex items-center gap-4 sm:gap-5">
          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 border-[#0B3B8C] bg-white/90 text-[#0B3B8C] flex items-center justify-center shrink-0 shadow-sm">
            <User className="w-7 h-7 sm:w-8 sm:h-8" />
          </div>
          <div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-[#0C2B64] tracking-tight">
              Hồ sơ Cá nhân
            </h1>
            <p className="text-xs sm:text-sm text-[#0C2B64]/80 font-semibold mt-0.5">
              Quản lý thông tin tài khoản và bảo mật của bạn
            </p>
          </div>
        </div>
      </section>

      {/* Top Row: Account Summary + Update Personal Info */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 1. Thẻ tóm tắt tài khoản */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_28px_-10px_rgba(12,43,100,0.12)] overflow-hidden flex flex-col">
          <div className="bg-gradient-to-r from-[#0C2B64] via-[#0B3B8C] to-[#0A2558] text-white px-5 py-3 flex items-center gap-2.5 font-extrabold text-sm">
            <IdCard className="w-4 h-4 text-sky-200 shrink-0" />
            <span>Tóm tắt tài khoản</span>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col sm:flex-row items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-[#DCEBFF] to-[#93C5FD] border-4 border-white shadow-md flex items-center justify-center text-2xl sm:text-3xl font-extrabold text-[#0C2B64]">
                {initials || 'U'}
              </div>
              <span
                title="Ảnh đại diện tài khoản"
                className="absolute bottom-1 right-1 w-8 h-8 rounded-full bg-[#0B3B8C] text-white border-2 border-white flex items-center justify-center shadow-sm"
              >
                <Camera className="w-4 h-4" />
              </span>
            </div>

            <div className="flex-1 w-full space-y-2.5 text-center sm:text-left">
              <div className="text-base sm:text-lg font-extrabold text-[#0C2B64]">
                {user?.ho_ten ?? 'Người dùng'}
              </div>
              <div className="space-y-1.5 text-xs text-[#0C2B64]/85 font-medium">
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                  <span className="truncate">{user?.email ?? ''}</span>
                </div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <User className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                  <span>
                    {user?.vai_tro_he_thong
                      ? getRoleLabel(user.vai_tro_he_thong)
                      : 'Người thực thi'}
                  </span>
                </div>
                <div className="flex items-center justify-center sm:justify-start gap-2">
                  <Building2 className="w-3.5 h-3.5 text-[#0B3B8C] shrink-0" />
                  <span>{user?.phong_ban?.ten_phong_ban ?? 'Chưa gắn phòng ban'}</span>
                </div>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                    isActive
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isActive ? 'bg-emerald-500' : 'bg-slate-400'
                    }`}
                  />
                  {isActive ? 'Đang hoạt động' : 'Tạm khóa'}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Form Cập nhật Thông tin Cá nhân */}
        <form
          onSubmit={(e) => void handleSaveInfo(e)}
          className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_28px_-10px_rgba(12,43,100,0.12)] overflow-hidden flex flex-col"
        >
          <div className="bg-gradient-to-r from-[#0C2B64] via-[#0B3B8C] to-[#0A2558] text-white px-5 py-3 flex items-center gap-2.5 font-extrabold text-sm">
            <PenLine className="w-4 h-4 text-sky-200 shrink-0" />
            <span>Cập nhật Thông tin Cá nhân</span>
          </div>

          <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4 text-xs">
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-4 font-bold text-[#0C2B64]">
                  Họ và tên <span className="text-red-500">(*)</span>
                </label>
                <input
                  required
                  minLength={2}
                  value={hoTen}
                  onChange={(e) => setHoTen(e.target.value)}
                  className="sm:col-span-8 w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3.5 py-2.5 text-[#0C2B64] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0B3B8C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-4 font-bold text-[#0C2B64]">
                  Số điện thoại <span className="text-red-500">(*)</span>
                </label>
                <input
                  value={soDienThoai}
                  onChange={(e) => setSoDienThoai(e.target.value)}
                  placeholder="0912 345 678"
                  className="sm:col-span-8 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[#0C2B64] font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0B3B8C]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-3">
                <label className="sm:col-span-4 font-bold text-[#0C2B64]">Email</label>
                <input
                  disabled
                  value={user?.email ?? ''}
                  className="sm:col-span-8 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-slate-500 font-medium cursor-not-allowed"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={savingInfo}
                className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-all"
              >
                <Save className="w-4 h-4" />
                <span>{savingInfo ? 'Đang lưu...' : 'Lưu thông tin'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* 3. Form Đổi Mật khẩu */}
      <form
        onSubmit={(e) => void handleChangePassword(e)}
        className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_28px_-10px_rgba(12,43,100,0.12)] overflow-hidden"
      >
        <div className="bg-gradient-to-r from-[#0C2B64] via-[#0B3B8C] to-[#0A2558] text-white px-5 py-3 flex items-center gap-2.5 font-extrabold text-sm">
          <Lock className="w-4 h-4 text-sky-200 shrink-0" />
          <span>Đổi Mật khẩu</span>
        </div>

        <div className="p-5 sm:p-6 space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block font-bold text-[#0C2B64] mb-1.5">
                Mật khẩu hiện tại <span className="text-red-500">(*)</span>
              </label>
              <div className="relative">
                <input
                  type={showOld ? 'text' : 'password'}
                  required
                  value={matKhauCu}
                  onChange={(e) => setMatKhauCu(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white pl-3.5 pr-10 py-2.5 text-[#0C2B64] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0B3B8C]"
                />
                <button
                  type="button"
                  onClick={() => setShowOld((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0C2B64]"
                >
                  {showOld ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#0C2B64] mb-1.5">
                Mật khẩu mới <span className="text-red-500">(*)</span>
              </label>
              <div className="relative">
                <input
                  type={showNew ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={matKhauMoi}
                  onChange={(e) => setMatKhauMoi(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white pl-3.5 pr-10 py-2.5 text-[#0C2B64] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0B3B8C]"
                />
                <button
                  type="button"
                  onClick={() => setShowNew((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0C2B64]"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-[#0C2B64] mb-1.5">
                Xác nhận mật khẩu mới <span className="text-red-500">(*)</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={xacNhanMatKhau}
                  onChange={(e) => setXacNhanMatKhau(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white pl-3.5 pr-10 py-2.5 text-[#0C2B64] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-[#0B3B8C]"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0C2B64]"
                >
                  {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              disabled={savingPass}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#0B3B8C] hover:bg-[#0C2B64] text-white font-extrabold inline-flex items-center justify-center gap-2 shadow-md transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{savingPass ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}</span>
            </button>
          </div>
        </div>
      </form>

      {isInternal && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_10px_28px_-10px_rgba(12,43,100,0.12)] overflow-hidden">
          <div className="bg-gradient-to-r from-[#0C2B64] via-[#0B3B8C] to-[#0A2558] text-white px-5 py-3 flex items-center gap-2.5 font-extrabold text-sm">
            <CalendarDays className="w-4 h-4 text-sky-200 shrink-0" />
            <span>Đăng ký Lịch nghỉ phép / Công tác cá nhân</span>
          </div>

          <div className="p-5 sm:p-6 space-y-5 text-xs">
            <form
              onSubmit={(e) => void handleCreateMySchedule(e)}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block font-bold text-[#0C2B64] mb-1.5">Loại lịch</label>
                <select
                  value={loaiNgay}
                  onChange={(e) =>
                    setLoaiNgay(e.target.value as 'NGHI_PHEP' | 'CONG_TAC' | 'TANG_CA')
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-[#0C2B64] font-semibold"
                >
                  <option value="NGHI_PHEP">Nghỉ phép</option>
                  <option value="CONG_TAC">Công tác</option>
                  <option value="TANG_CA">Tăng ca</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-[#0C2B64] mb-1.5">Từ ngày → Đến ngày</label>
                <div className="flex gap-1.5">
                  <input
                    type="date"
                    required
                    value={tuNgay}
                    onChange={(e) => setTuNgay(e.target.value)}
                    className="w-1/2 rounded-xl border border-slate-200 bg-slate-50/50 px-2 py-2.5 text-[#0C2B64]"
                  />
                  <input
                    type="date"
                    required
                    value={denNgay}
                    onChange={(e) => setDenNgay(e.target.value)}
                    className="w-1/2 rounded-xl border border-slate-200 bg-slate-50/50 px-2 py-2.5 text-[#0C2B64]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#0C2B64] mb-1.5">Lý do / Ghi chú</label>
                <input
                  value={ghiChuLich}
                  onChange={(e) => setGhiChuLich(e.target.value)}
                  placeholder="VD: Nghỉ phép năm, đi công tác..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 px-3 py-2.5 text-[#0C2B64]"
                />
              </div>
              <button
                type="submit"
                disabled={savingSchedule}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4" />
                <span>{savingSchedule ? 'Đang lưu...' : 'Đăng ký lịch'}</span>
              </button>
            </form>

            {mySchedules.length > 0 && (
              <div className="border border-slate-100 rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
                    <tr>
                      <th className="px-4 py-2.5">Phạm vi</th>
                      <th className="px-4 py-2.5">Loại</th>
                      <th className="px-4 py-2.5">Thời gian</th>
                      <th className="px-4 py-2.5">Ghi chú</th>
                      <th className="px-4 py-2.5 text-right">Xóa</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {mySchedules.map((s) => (
                      <tr key={s.ma_lich}>
                        <td className="px-4 py-2.5 font-semibold text-[#0C2B64]">
                          {s.pham_vi === 'TOAN_CONG_TY' ? 'Toàn đơn vị' : 'Cá nhân'}
                        </td>
                        <td className="px-4 py-2.5 font-bold text-[#1D7AFC]">{s.loai_ngay}</td>
                        <td className="px-4 py-2.5 text-slate-600">
                          {s.tu_ngay.slice(0, 10)} → {s.den_ngay.slice(0, 10)}
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{s.ghi_chu ?? '—'}</td>
                        <td className="px-4 py-2.5 text-right">
                          {s.pham_vi === 'CA_NHAN' && s.ma_nguoi_dung === user?.ma_nguoi_dung && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteMySchedule(s.ma_lich)}
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 inline-flex"
                              title="Xóa lịch cá nhân"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
