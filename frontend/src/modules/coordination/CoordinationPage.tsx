import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
  Users,
  Wrench,
  Zap
} from 'lucide-react';
import { useSocket } from '../../app/SocketContext';
import { useToast } from '../../app/ToastContext';
import { PaginationBar, usePagination } from '../../components/PaginationBar';
import { ApiSuccessResponse, apiClient, extractApiErrorMessage } from '../../lib/apiClient';
import type { IssueItem, TaskItem, UserProfile } from '../../types/qlcv';
import {
  CoordinationExecutionPanel,
  CoordMethod
} from './components/CoordinationExecutionPanel';

function suggestMethod(loaiVanDe: string): CoordMethod {
  if (loaiVanDe === 'QUA_TAI') return 'BO_SUNG_NGUON_LUC';
  if (loaiVanDe === 'TRUNG_LICH' || loaiVanDe === 'THIEU_NGUON_LUC') return 'DOI_NHAN_SU';
  if (loaiVanDe === 'THAY_DOI_YEU_CAU') return 'DIEU_CHINH_DEADLINE';
  return 'GUI_NHAC_VIEC';
}

export function CoordinationPage() {
  const { lastEventTick } = useSocket();
  const { pushToast } = useToast();
  const [issues, setIssues] = useState<IssueItem[]>([]);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [scanning, setScanning] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [selectedIssue, setSelectedIssue] = useState<IssueItem | null>(null);
  const [maCongViec, setMaCongViec] = useState('');
  const [phuongAn, setPhuongAn] = useState<CoordMethod>('GUI_NHAC_VIEC');
  const [nguyenNhan, setNguyenNhan] = useState('');
  const [newDeadline, setNewDeadline] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [splitHours, setSplitHours] = useState(4);
  const [subtaskTitle, setSubtaskTitle] = useState('');
  const [closeAfterExecute, setCloseAfterExecute] = useState(true);

  const handleSelectIssue = useCallback((issue: IssueItem) => {
    setSelectedIssue(issue);
    setMaCongViec(issue.ma_cong_viec);
    setPhuongAn(suggestMethod(issue.loai_van_de));
    setNguyenNhan(issue.mo_ta_nguyen_nhan || 'Cần điều phối xử lý sự cố kịp tiến độ.');
    setNewDeadline(issue.cong_viec?.deadline?.slice(0, 10) ?? '');
    setSubtaskTitle(`Hỗ trợ xử lý: ${issue.cong_viec?.ten_cong_viec ?? issue.ma_cong_viec}`);
  }, []);

  const loadData = useCallback(async () => {
    try {
      const [issRes, taskRes, userRes] = await Promise.all([
        apiClient.get<ApiSuccessResponse<IssueItem[]>>('/coordination/issues'),
        apiClient.get<ApiSuccessResponse<TaskItem[]>>('/planning/tasks'),
        apiClient.get<ApiSuccessResponse<UserProfile[]>>('/catalog/users')
      ]);
      const allIssues = issRes.data.data;
      const internalUsers = userRes.data.data.filter(
        (u) => u.trang_thai === 'HOAT_DONG' && u.vai_tro_he_thong !== 'NGUOI_YEU_CAU'
      );
      setIssues(allIssues);
      setTasks(taskRes.data.data);
      setUsers(internalUsers);

      if (internalUsers[0]) {
        setTargetUserId((prev) => prev || internalUsers[0].ma_nguoi_dung);
      }
      if (taskRes.data.data[0]) {
        setMaCongViec((p) => p || taskRes.data.data[0].ma_cong_viec);
      }
      const firstOpen = allIssues.find((i) => i.trang_thai !== 'DA_XU_LY_XONG');
      setSelectedIssue((cur) => {
        if (cur) {
          const stillOpen = allIssues.find(
            (i) => i.ma_dieu_phoi === cur.ma_dieu_phoi && i.trang_thai !== 'DA_XU_LY_XONG'
          );
          if (stillOpen) return stillOpen;
        }
        if (firstOpen) {
          setMaCongViec(firstOpen.ma_cong_viec);
          setPhuongAn(suggestMethod(firstOpen.loai_van_de));
          setNguyenNhan(firstOpen.mo_ta_nguyen_nhan || '');
          setNewDeadline(firstOpen.cong_viec?.deadline?.slice(0, 10) ?? '');
          return firstOpen;
        }
        return null;
      });
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    void loadData();
  }, [loadData, lastEventTick]);

  const handleScanSla = async () => {
    setScanning(true);
    try {
      const res = await apiClient.post<
        ApiSuccessResponse<{ overdueFound: number; newAlertsCreated: number }>
      >('/coordination/scan');
      pushToast(
        `Quét SLA xong: ${res.data.data.overdueFound} trễ hạn, ${res.data.data.newAlertsCreated} cảnh báo mới`,
        'info'
      );
      void loadData();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setScanning(false);
    }
  };

  const handleExecute = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await apiClient.post<ApiSuccessResponse<IssueItem>>('/coordination/execute', {
        ma_dieu_phoi: selectedIssue?.ma_dieu_phoi ?? null,
        ma_cong_viec: selectedIssue?.ma_cong_viec ?? maCongViec,
        loai_van_de: selectedIssue?.loai_van_de ?? 'CHAM_TIEN_DO',
        phuong_an_dieu_phoi: phuongAn,
        mo_ta_nguyen_nhan: nguyenNhan,
        new_deadline: phuongAn === 'DIEU_CHINH_DEADLINE' ? newDeadline : null,
        new_ma_nguoi_dung:
          phuongAn === 'BO_SUNG_NGUON_LUC' ||
          phuongAn === 'DOI_NHAN_SU' ||
          phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC'
            ? targetUserId
            : null,
        split_hours:
          phuongAn === 'BO_SUNG_NGUON_LUC' || phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC'
            ? splitHours
            : undefined,
        subtask_title: phuongAn === 'PHAN_CHIA_LAI_CONG_VIEC' ? subtaskTitle : null
      });

      const recordId = res.data.data.ma_dieu_phoi;
      if (selectedIssue && closeAfterExecute && recordId) {
        await apiClient.patch(`/coordination/${recordId}/close`, {
          ket_qua_khac_phuc: `Đã xử lý bằng phương án [${phuongAn}]: ${nguyenNhan}`
        });
        pushToast('Đã thực thi điều phối & đóng sự cố thành công', 'success');
      } else {
        pushToast('Đã thực thi phương án điều phối & lưu vết', 'success');
      }
      void loadData();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = async (maDieuPhoi: string) => {
    try {
      await apiClient.patch(`/coordination/${maDieuPhoi}/close`, {
        ket_qua_khac_phuc: 'Đã xử lý xong và ổn định tiến độ'
      });
      pushToast('Đã đóng hồ sơ điều phối', 'success');
      void loadData();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const openIssues = issues.filter((i) => i.trang_thai !== 'DA_XU_LY_XONG');
  const closedIssues = issues.filter((i) => i.trang_thai === 'DA_XU_LY_XONG');
  const openPagination = usePagination(openIssues, 6);
  const closedPagination = usePagination(closedIssues, 6);
  const overdueIssues = openIssues.filter((i) => i.loai_van_de === 'CHAM_TIEN_DO').length;
  const overloadIssues = openIssues.filter((i) => i.loai_van_de === 'QUA_TAI').length;
  const slaRate =
    tasks.length > 0
      ? Math.max(0, Math.round(((tasks.length - overdueIssues) / tasks.length) * 1000) / 10)
      : 100;

  return (
    <div className="space-y-5">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0C2B64] to-[#0B3B8C] text-white flex items-center justify-center shadow-sm shrink-0">
            <ShieldAlert className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#0C2B64]">
              Trung tâm Xử lý & Điều phối SLA
            </h1>
            <p className="text-xs text-[#0C2B64]/70 font-medium">
              Chọn từng sự cố phát sinh để xem ngữ cảnh và thiết lập phương án điều phối xử lý dứt điểm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-blue-100 text-xs font-bold text-[#0C2B64] shadow-sm">
            <Clock className="w-3.5 h-3.5 text-[#0B3B8C]" />
            <span>Cron tự động: 08:00 sáng hằng ngày</span>
          </span>
          <button
            type="button"
            disabled={scanning}
            onClick={() => void handleScanSla()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-xs font-extrabold shadow-sm transition-all"
          >
            <Zap className={`w-4 h-4 ${scanning ? 'animate-pulse' : ''}`} />
            <span>{scanning ? 'Đang quét...' : 'Quét Trễ hạn & Quá tải ngay'}</span>
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          {
            label: 'Vấn đề đang mở',
            val: openIssues.length,
            icon: Clock,
            card: 'bg-gradient-to-b from-[#F0F7FF] to-[#E3EEFF] border-[#CFE1FF]',
            ic: 'bg-[#1D7AFC] text-white'
          },
          {
            label: 'Tỷ lệ SLA đúng hạn',
            val: `${slaRate}%`,
            icon: CheckCircle2,
            card: 'bg-gradient-to-b from-[#EEFCF4] to-[#DCF7E8] border-[#BCEFD2]',
            ic: 'bg-[#16A34A] text-white'
          },
          {
            label: 'Cảnh báo trễ hạn',
            val: overdueIssues,
            icon: AlertTriangle,
            card: 'bg-gradient-to-b from-[#FFFBEB] to-[#FEF2CC] border-[#FDE68A]',
            ic: 'bg-[#F59E0B] text-white'
          },
          {
            label: 'Quá tải công việc',
            val: overloadIssues,
            icon: Users,
            card: 'bg-gradient-to-b from-[#F5F3FF] to-[#EAE4FF] border-[#DDD6FE]',
            ic: 'bg-[#7C3AED] text-white'
          },
          {
            label: 'Đã khắc phục',
            val: closedIssues.length,
            icon: TrendingUp,
            card: 'bg-gradient-to-b from-[#ECFEFF] to-[#D7F8FC] border-[#A5F3FC]',
            ic: 'bg-[#06B6D4] text-white'
          }
        ].map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`rounded-2xl border p-3.5 shadow-sm flex items-center gap-3 ${c.card}`}>
              <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 shadow-sm ${c.ic}`}>
                <Icon className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xl font-extrabold text-[#0F172A] leading-tight">{c.val}</div>
                <div className="text-[11px] font-semibold text-slate-600">{c.label}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main 2-Column Workspace: Bước 1 (Danh sách sự cố bên trái) -> Bước 2 (Xử lý sự cố bên phải) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Bước 1 — Danh sách Sự cố cần xử lý */}
        <div className="lg:col-span-7 bg-white/95 rounded-2xl border border-blue-100/80 shadow-[0_6px_24px_-6px_rgba(15,49,138,0.08)] overflow-hidden flex flex-col">
          <div className="px-5 py-3.5 bg-gradient-to-r from-[#1D7AFC] to-[#0D5CE8] text-white flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm">
              <AlertTriangle className="w-4 h-4" />
              <span>Bước 1: Chọn Sự cố cần xử lý ({openIssues.length})</span>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-semibold inline-flex items-center gap-1"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Làm mới
            </button>
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
                <tr>
                  <th className="px-4 py-3">Loại sự cố</th>
                  <th className="px-4 py-3">Công việc / Nguyên nhân</th>
                  <th className="px-3 py-3">Trạng thái</th>
                  <th className="px-3 py-3">Hạn</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {openPagination.pagedItems.map((i) => {
                  const isSelected = selectedIssue?.ma_dieu_phoi === i.ma_dieu_phoi;
                  return (
                    <tr
                      key={i.ma_dieu_phoi}
                      onClick={() => handleSelectIssue(i)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-blue-50/90' : 'hover:bg-blue-50/30'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-[10px] font-bold whitespace-nowrap">
                          <AlertCircle className="w-3 h-3" />{' '}
                          {i.loai_van_de === 'CHAM_TIEN_DO'
                            ? 'Chậm tiến độ'
                            : i.loai_van_de === 'QUA_TAI'
                              ? 'Quá tải'
                              : i.loai_van_de === 'TRUNG_LICH'
                                ? 'Trùng lịch'
                                : i.loai_van_de === 'THIEU_NGUON_LUC'
                                  ? 'Thiếu nguồn lực'
                                  : i.loai_van_de}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-[#0F172A]">
                          {i.cong_viec?.ten_cong_viec ?? i.ma_cong_viec}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">
                          {i.mo_ta_nguyen_nhan}
                        </div>
                      </td>
                      <td className="px-3 py-3 font-semibold text-amber-700 whitespace-nowrap">
                        {i.trang_thai === 'MOI_GHI_NHAN' ? 'Mới ghi nhận' : 'Đang khắc phục'}
                      </td>
                      <td className="px-3 py-3 text-slate-600 whitespace-nowrap">
                        {i.cong_viec?.deadline?.slice(0, 10) ?? '—'}
                      </td>
                      <td
                        className="px-4 py-3 text-right whitespace-nowrap space-x-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectIssue(i)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-bold shadow-sm transition-colors ${
                            isSelected
                              ? 'bg-[#EA580C] text-white'
                              : 'bg-[#0B3B8C] hover:bg-[#0C2B64] text-white'
                          }`}
                        >
                          <Wrench className="w-3 h-3" /> {isSelected ? 'Đang chọn' : 'Xử lý'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleClose(i.ma_dieu_phoi)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 text-emerald-700 font-semibold"
                          title="Đóng nhanh sự cố"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Đóng
                        </button>
                      </td>
                    </tr>
                  );
                })}
                {openIssues.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-xs text-slate-400">
                      Không có cảnh báo SLA hay vấn đề nào đang mở
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={openPagination.page}
            pageSize={openPagination.pageSize}
            totalItems={openPagination.totalItems}
            onPageChange={openPagination.setPage}
            itemLabel="vấn đề"
          />
        </div>

        {/* Right: Bước 2 — Xử lý chi tiết cho sự cố đang chọn */}
        <CoordinationExecutionPanel
          selectedIssue={selectedIssue}
          onClearIssue={() => setSelectedIssue(null)}
          tasks={tasks}
          users={users}
          maCongViec={maCongViec}
          setMaCongViec={setMaCongViec}
          phuongAn={phuongAn}
          setPhuongAn={setPhuongAn}
          nguyenNhan={nguyenNhan}
          setNguyenNhan={setNguyenNhan}
          newDeadline={newDeadline}
          setNewDeadline={setNewDeadline}
          targetUserId={targetUserId}
          setTargetUserId={setTargetUserId}
          splitHours={splitHours}
          setSplitHours={setSplitHours}
          subtaskTitle={subtaskTitle}
          setSubtaskTitle={setSubtaskTitle}
          closeAfterExecute={closeAfterExecute}
          setCloseAfterExecute={setCloseAfterExecute}
          submitting={submitting}
          onSubmit={(e) => void handleExecute(e)}
        />
      </div>

      {/* Bottom Card: Lịch sử điều phối đã xử lý */}
      <div className="bg-white/95 rounded-2xl border border-blue-100/80 shadow-sm overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
            <Clock className="w-4 h-4 text-[#6366F1]" />
            <span>Lịch sử điều phối đã xử lý</span>
          </div>
          <span className="text-xs font-semibold text-slate-400">
            {closedIssues.length} hồ sơ đã xử lý
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="px-4 py-2.5">Thời gian</th>
                <th className="px-4 py-2.5">Công việc</th>
                <th className="px-4 py-2.5">Phương án</th>
                <th className="px-4 py-2.5">Kết quả khắc phục</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {closedPagination.pagedItems.map((c) => (
                <tr key={c.ma_dieu_phoi}>
                  <td className="px-4 py-2.5 text-slate-500">{c.ngay_ghi_nhan?.slice(0, 10) ?? '—'}</td>
                  <td className="px-4 py-2.5 font-semibold text-[#0F172A]">
                    {c.cong_viec?.ten_cong_viec ?? c.ma_cong_viec}
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold">
                      {c.phuong_an_dieu_phoi ?? c.loai_van_de}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[#15803D] font-semibold">
                    ✓ {c.ket_qua_khac_phuc ?? 'Đã hoàn tất'}
                  </td>
                </tr>
              ))}
              {closedIssues.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                    Chưa có lịch sử điều phối nào được đóng
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <PaginationBar
          page={closedPagination.page}
          pageSize={closedPagination.pageSize}
          totalItems={closedPagination.totalItems}
          onPageChange={closedPagination.setPage}
          itemLabel="hồ sơ đã xử lý"
        />
      </div>
    </div>
  );
}
