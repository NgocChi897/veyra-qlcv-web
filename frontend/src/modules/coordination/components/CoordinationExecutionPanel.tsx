import React from 'react';
import {
  AlertTriangle,
  BellRing,
  Calendar,
  Info,
  RefreshCw,
  RotateCcw,
  Scissors,
  Send,
  Settings,
  UserCheck,
  UserPlus,
  Users
} from 'lucide-react';
import type { IssueItem, TaskItem, UserProfile } from '../../../types/qlcv';

export type CoordMethod =
  | 'GUI_NHAC_VIEC'
  | 'YEU_CAU_LAM_LAI'
  | 'DIEU_CHINH_DEADLINE'
  | 'BO_SUNG_NGUON_LUC'
  | 'DOI_NHAN_SU'
  | 'PHAN_CHIA_LAI_CONG_VIEC';

const COORD_OPTIONS: Array<{
  id: CoordMethod;
  label: string;
  hint: string;
  icon: typeof BellRing;
}> = [
  { id: 'GUI_NHAC_VIEC', label: 'Nhắc việc khẩn', hint: 'Gửi cảnh báo & đôn đốc tiến độ', icon: BellRing },
  { id: 'DIEU_CHINH_DEADLINE', label: 'Gia hạn Deadline', hint: 'Cập nhật hạn mới cho Task', icon: Calendar },
  { id: 'YEU_CAU_LAM_LAI', label: 'Yêu cầu làm lại', hint: 'Đưa Task về trạng thái làm lại', icon: RotateCcw },
  { id: 'BO_SUNG_NGUON_LUC', label: 'Bổ sung nhân sự', hint: 'Thêm người phối hợp san sẻ giờ', icon: UserPlus },
  { id: 'DOI_NHAN_SU', label: 'Đổi phụ trách', hint: 'Chuyển giao sang người mới', icon: UserCheck },
  { id: 'PHAN_CHIA_LAI_CONG_VIEC', label: 'Tách việc mới', hint: 'Tách bớt khối lượng sang Task mới', icon: Scissors }
];

const ISSUE_TYPE_LABEL: Record<string, string> = {
  CHAM_TIEN_DO: 'Chậm tiến độ',
  QUA_TAI: 'Quá tải công việc',
  TRUNG_LICH: 'Trùng lịch nghỉ',
  THIEU_NGUON_LUC: 'Thiếu nguồn lực',
  THAY_DOI_YEU_CAU: 'Thay đổi yêu cầu',
  KHAC: 'Vấn đề khác'
};

interface CoordinationExecutionPanelProps {
  selectedIssue: IssueItem | null;
  onClearIssue: () => void;
  tasks: TaskItem[];
  users: UserProfile[];
  maCongViec: string;
  setMaCongViec: (v: string) => void;
  phuongAn: CoordMethod;
  setPhuongAn: (v: CoordMethod) => void;
  nguyenNhan: string;
  setNguyenNhan: (v: string) => void;
  newDeadline: string;
  setNewDeadline: (v: string) => void;
  targetUserId: string;
  setTargetUserId: (v: string) => void;
  splitHours: number;
  setSplitHours: (v: number) => void;
  subtaskTitle: string;
  setSubtaskTitle: (v: string) => void;
  closeAfterExecute: boolean;
  setCloseAfterExecute: (v: boolean) => void;
  submitting: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export function CoordinationExecutionPanel(p: CoordinationExecutionPanelProps) {
  const needsTargetStaff =
    p.phuongAn === 'BO_SUNG_NGUON_LUC' ||
    p.phuongAn === 'DOI_NHAN_SU' ||
    p.phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC';
  const needsHours =
    p.phuongAn === 'BO_SUNG_NGUON_LUC' || p.phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC';
  const selectedTask = p.tasks.find((t) => t.ma_cong_viec === p.maCongViec);

  return (
    <form
      onSubmit={p.onSubmit}
      className="lg:col-span-5 bg-white/95 rounded-2xl border border-blue-100/80 shadow-[0_6px_24px_-6px_rgba(15,49,138,0.08)] overflow-hidden flex flex-col"
    >
      <div className="px-5 py-3.5 bg-gradient-to-r from-[#0C2B64] to-[#0B3B8C] text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold text-sm">
          <Settings className="w-4 h-4" />
          <span>Bước 2: Xử lý Sự cố đang chọn</span>
        </div>
        {p.selectedIssue && (
          <button
            type="button"
            onClick={p.onClearIssue}
            className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 transition-colors"
          >
            Chọn việc khác
          </button>
        )}
      </div>

      <div className="p-5 space-y-4 text-xs flex-1">
        {/* Khối 1: Hiển thị RÕ Sự cố đang cần xử lý */}
        {p.selectedIssue ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Sự cố: {p.selectedIssue.ma_dieu_phoi}</span>
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-bold">
                {ISSUE_TYPE_LABEL[p.selectedIssue.loai_van_de] ?? p.selectedIssue.loai_van_de}
              </span>
            </div>
            <div className="font-bold text-[#0C2B64] text-sm">
              {p.selectedIssue.cong_viec?.ten_cong_viec ?? p.selectedIssue.ma_cong_viec}
            </div>
            <div className="text-[11px] text-slate-600 flex flex-wrap gap-x-3 gap-y-0.5">
              <span>Mã việc: {p.selectedIssue.ma_cong_viec}</span>
              <span>
                Hạn hiện tại:{' '}
                <strong>{p.selectedIssue.cong_viec?.deadline?.slice(0, 10) ?? '—'}</strong>
              </span>
              <span>
                Trạng thái:{' '}
                <strong>
                  {p.selectedIssue.trang_thai === 'DANG_KHAC_PHUC'
                    ? 'Đang khắc phục'
                    : 'Mới ghi nhận'}
                </strong>
              </span>
            </div>
            <div className="text-[11px] text-slate-700 bg-white/80 rounded-lg p-2 border border-amber-200/70">
              <strong>Mô tả sự cố:</strong> {p.selectedIssue.mo_ta_nguyen_nhan}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3 space-y-2">
            <div className="font-bold text-[#0C2B64]">
              Chưa chọn sự cố cụ thể (hoặc tạo điều phối chủ động):
            </div>
            <select
              value={p.maCongViec}
              onChange={(e) => p.setMaCongViec(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-semibold text-slate-800"
            >
              {p.tasks.map((t) => (
                <option key={t.ma_cong_viec} value={t.ma_cong_viec}>
                  {t.ten_cong_viec} ({t.ma_cong_viec})
                </option>
              ))}
            </select>
            {selectedTask && (
              <div className="text-[11px] text-slate-500">
                Hạn hiện tại: {selectedTask.deadline?.slice(0, 10) ?? '—'} • Tiến độ:{' '}
                {selectedTask.phan_tram_hoan_thanh}%
              </div>
            )}
          </div>
        )}

        {/* Khối 2: Chọn Phương án xử lý cho sự cố trên */}
        <div>
          <label className="block font-bold text-[#0C2B64] mb-1.5">
            Chọn phương án xử lý cho sự cố này *
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {COORD_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const active = p.phuongAn === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => p.setPhuongAn(opt.id)}
                  title={opt.hint}
                  className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1 text-center transition-all ${
                    active
                      ? 'bg-[#EEF2FF] border-[#0B3B8C] text-[#0B3B8C] font-extrabold shadow-sm ring-1 ring-[#0B3B8C]/30'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] leading-tight">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Ô nhập động theo phương án */}
        {p.phuongAn === 'DIEU_CHINH_DEADLINE' && (
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Deadline mới *</label>
            <input
              type="date"
              required
              value={p.newDeadline}
              onChange={(e) => p.setNewDeadline(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        )}

        {p.phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC' && (
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Tên công việc tách ra *
            </label>
            <input
              required
              minLength={3}
              value={p.subtaskTitle}
              onChange={(e) => p.setSubtaskTitle(e.target.value)}
              placeholder="VD: Hỗ trợ kiểm thử phần giao diện..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
        )}

        {needsTargetStaff && (
          <div className={`grid gap-2.5 ${needsHours ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1'}`}>
            <div className={needsHours ? 'sm:col-span-2' : ''}>
              <label className="block font-semibold text-slate-700 mb-1">
                <Users className="w-3.5 h-3.5 inline mr-1 text-[#0B3B8C]" />
                {p.phuongAn === 'DOI_NHAN_SU'
                  ? 'Nhân sự thay thế phụ trách *'
                  : 'Nhân sự bổ sung / nhận việc *'}
              </label>
              <select
                required
                value={p.targetUserId}
                onChange={(e) => p.setTargetUserId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                {p.users.map((u) => (
                  <option key={u.ma_nguoi_dung} value={u.ma_nguoi_dung}>
                    {u.ho_ten}
                  </option>
                ))}
              </select>
            </div>
            {needsHours && (
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số giờ san sẻ *</label>
                <input
                  type="number"
                  min={1}
                  max={200}
                  required
                  value={p.splitHours}
                  onChange={(e) => p.setSplitHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"
                />
              </div>
            )}
          </div>
        )}

        <div>
          <div className="flex justify-between mb-1">
            <label className="font-semibold text-slate-700">Phương án / Lý do xử lý *</label>
            <span className="text-[10px] text-slate-400">{p.nguyenNhan.length}/1000</span>
          </div>
          <textarea
            required
            minLength={3}
            maxLength={1000}
            rows={3}
            value={p.nguyenNhan}
            onChange={(e) => p.setNguyenNhan(e.target.value)}
            placeholder="Nhập hướng xử lý cụ thể cho sự cố này..."
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
        </div>

        {p.selectedIssue && (
          <label className="flex items-center gap-2 text-xs font-semibold text-[#0C2B64] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={p.closeAfterExecute}
              onChange={(e) => p.setCloseAfterExecute(e.target.checked)}
              className="accent-[#0B3B8C] w-4 h-4"
            />
            <span>Đánh dấu đã khắc phục xong sự cố này ngay sau khi thực thi</span>
          </label>
        )}

        <div className="rounded-xl bg-[#F0F7FF] border border-[#CFE1FF] p-3 flex items-start gap-2 text-[11px] text-[#1E40AF]">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <strong>Lưu vết tự động:</strong> Hệ thống ghi nhận đầy đủ giá trị trước → sau vào hồ sơ điều phối và Nhật ký Hệ thống.
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => p.setNguyenNhan('')}
            className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Đặt lại
          </button>
          <button
            type="submit"
            disabled={p.submitting}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white font-bold inline-flex items-center gap-1.5 shadow-sm disabled:opacity-50"
          >
            {p.submitting ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5" />
            )}
            <span>{p.submitting ? 'Đang xử lý...' : 'Thực thi Điều phối'}</span>
          </button>
        </div>
      </div>
    </form>
  );
}
