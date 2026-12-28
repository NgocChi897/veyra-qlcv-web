import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarDays,
  History,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Tag,
  Trash2,
  Unlock,
  Users
} from 'lucide-react';
import { useAuth } from '../../app/AuthContext';
import { useToast } from '../../app/ToastContext';
import { PaginationBar, usePagination } from '../../components/PaginationBar';
import { extractApiErrorMessage } from '../../lib/apiClient';
import type {
  AuditLogItem,
  DepartmentItem,
  RoleLabelsMap,
  ScheduleItem,
  SystemConfigItem,
  UserProfile,
  VaiTroHeThong,
  WorkGroupItem
} from '../../types/qlcv';
import { adminApi } from './admin.api';
import { AdminAddUserModal, AdminSchedulesTab } from './components/AdminTabs';

const ROLE_PILL: Record<VaiTroHeThong, string> = {
  ADMIN: 'bg-[#FEE2E2] text-[#DC2626]',
  LANH_DAO: 'bg-[#E0ECFF] text-[#1D4ED8]',
  DIEU_PHOI: 'bg-[#F3E8FF] text-[#7E22CE]',
  THUC_THI: 'bg-[#DCFCE7] text-[#15803D]',
  NGUOI_YEU_CAU: 'bg-[#FEF3C7] text-[#B45309]'
};

const ROLE_PRESETS: Array<{ label: string; values: RoleLabelsMap }> = [
  {
    label: 'Mặc định (Đa cơ quan)',
    values: {
      ADMIN: 'Quản trị Hệ thống',
      LANH_DAO: 'Lãnh đạo',
      DIEU_PHOI: 'Điều phối viên',
      THUC_THI: 'Người thực thi',
      NGUOI_YEU_CAU: 'Người yêu cầu'
    }
  },
  {
    label: 'Cơ quan Nhà nước',
    values: {
      ADMIN: 'Quản trị Hệ thống',
      LANH_DAO: 'Thủ trưởng đơn vị',
      DIEU_PHOI: 'Chánh Văn phòng / Điều phối',
      THUC_THI: 'Chuyên viên',
      NGUOI_YEU_CAU: 'Công dân / Đơn vị gửi'
    }
  },
  {
    label: 'Doanh nghiệp / Công ty',
    values: {
      ADMIN: 'Quản trị Hệ thống',
      LANH_DAO: 'Giám đốc',
      DIEU_PHOI: 'Trưởng phòng',
      THUC_THI: 'Nhân viên',
      NGUOI_YEU_CAU: 'Khách hàng'
    }
  },
  {
    label: 'Trường học / Đào tạo',
    values: {
      ADMIN: 'Quản trị Hệ thống',
      LANH_DAO: 'Ban Giám hiệu',
      DIEU_PHOI: 'Trưởng khoa / Bộ môn',
      THUC_THI: 'Giảng viên / Giáo vụ',
      NGUOI_YEU_CAU: 'Sinh viên / Học viên'
    }
  }
];

function getInitials(name?: string): string {
  if (!name) return 'U';
  const parts = name.trim().split(/\s+/);
  return parts.length === 1 ? parts[0].slice(0, 2).toUpperCase() : `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AdminPage() {
  const { pushToast } = useToast();
  const { roleLabels, getRoleLabel, refreshRoleLabels } = useAuth();
  const [tab, setTab] = useState<'users' | 'schedules' | 'catalog' | 'logs'>('users');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [depts, setDepts] = useState<DepartmentItem[]>([]);
  const [configs, setConfigs] = useState<SystemConfigItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [logs, setLogs] = useState<AuditLogItem[]>([]);

  const [userSearch, setUserSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<UserProfile | null>(null);
  const [editRole, setEditRole] = useState<VaiTroHeThong>('THUC_THI');
  const [editDept, setEditDept] = useState<string>('');

  const [showAddUser, setShowAddUser] = useState(false);
  const [newName, setNewName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPass, setNewPass] = useState('Qlcv@2026');
  const [newRole, setNewRole] = useState<VaiTroHeThong>('THUC_THI');
  const [newDept, setNewDept] = useState('');

  const [draftRoleLabels, setDraftRoleLabels] = useState<RoleLabelsMap>(roleLabels);
  const [savingRoleLabels, setSavingRoleLabels] = useState(false);

  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptName, setNewDeptName] = useState('');
  const [workGroups, setWorkGroups] = useState<WorkGroupItem[]>([]);
  const [newGroupCode, setNewGroupCode] = useState('');
  const [newGroupName, setNewGroupName] = useState('');
  const [newTypeCode, setNewTypeCode] = useState('');
  const [newTypeGroup, setNewTypeGroup] = useState('');
  const [newTypeName, setNewTypeName] = useState('');
  const [newTypeSla, setNewTypeSla] = useState(24);
  const [editingCfgCode, setEditingCfgCode] = useState<string | null>(null);
  const [editingCfgVal, setEditingCfgVal] = useState('');

  useEffect(() => {
    setDraftRoleLabels(roleLabels);
  }, [roleLabels]);

  const [phamVi, setPhamVi] = useState<'TOAN_CONG_TY' | 'CA_NHAN'>('TOAN_CONG_TY');
  const [maNguoiDungLich, setMaNguoiDungLich] = useState('');
  const [loaiNgay, setLoaiNgay] = useState<'NGHI_LE' | 'NGHI_PHEP' | 'CONG_TAC' | 'TANG_CA'>('NGHI_LE');
  const [tuNgay, setTuNgay] = useState(() => new Date().toISOString().slice(0, 10));
  const [denNgay, setDenNgay] = useState(() => new Date().toISOString().slice(0, 10));
  const [ghiChuLich, setGhiChuLich] = useState('');

  const loadAll = useCallback(async () => {
    try {
      const res = await adminApi.fetchAll();
      setUsers(res.users);
      if (res.users[0]) {
        setMaNguoiDungLich((p) => p || res.users[0].ma_nguoi_dung);
        setSelectedUser((prev) => {
          const target = prev ? res.users.find((u) => u.ma_nguoi_dung === prev.ma_nguoi_dung) ?? res.users[0] : res.users[0];
          if (target) {
            setEditRole(target.vai_tro_he_thong);
            setEditDept(target.ma_phong_ban ?? '');
          }
          return target;
        });
      }
      setDepts(res.departments);
      if (res.departments[0]) setNewDept((p) => p || res.departments[0].ma_phong_ban);
      setWorkGroups(res.workGroups);
      if (res.workGroups[0]) setNewTypeGroup((p) => p || res.workGroups[0].ma_nhom);
      setConfigs(res.configs);
      setSchedules(res.schedules);
      setLogs(res.logs);
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  }, [pushToast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleSelectUser = (u: UserProfile) => {
    setSelectedUser(u);
    setEditRole(u.vai_tro_he_thong);
    setEditDept(u.ma_phong_ban ?? '');
  };

  const handleSaveSelectedUser = async () => {
    if (!selectedUser) return;
    try {
      await adminApi.updateUser(selectedUser.ma_nguoi_dung, { vai_tro_he_thong: editRole, ma_phong_ban: editDept || null });
      pushToast('Đã lưu thay đổi phân quyền & phòng ban', 'success');
      void loadAll();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const handleToggleLock = async (u: UserProfile) => {
    const nextStatus = u.trang_thai === 'HOAT_DONG' ? 'KHOA' : 'HOAT_DONG';
    try {
      await adminApi.updateUser(u.ma_nguoi_dung, { trang_thai: nextStatus });
      pushToast(nextStatus === 'HOAT_DONG' ? `Đã mở khóa ${u.ho_ten}` : `Đã khóa tài khoản ${u.ho_ten}`, 'info');
      void loadAll();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createUser({ ho_ten: newName, email: newEmail, mat_khau: newPass, vai_tro_he_thong: newRole, ma_phong_ban: newDept || undefined, gio_lam_chuan_ngay: 8 });
      pushToast('Đã thêm nhân sự mới thành công', 'success');
      setShowAddUser(false);
      setNewName('');
      setNewEmail('');
      void loadAll();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminApi.createSchedule({ pham_vi: phamVi, ma_nguoi_dung: phamVi === 'CA_NHAN' ? maNguoiDungLich : null, loai_ngay: loaiNgay, tu_ngay: tuNgay, den_ngay: denNgay, gio_dieu_chinh_ngay: 0, ghi_chu: ghiChuLich || null });
      pushToast('Đã thêm lịch làm việc / ngày nghỉ mới', 'success');
      setGhiChuLich('');
      void loadAll();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteSchedule = async (maLich: string) => {
    try {
      await adminApi.deleteSchedule(maLich);
      pushToast('Đã xóa lịch nghỉ', 'info');
      void loadAll();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = userSearch.trim().toLowerCase();
    return !q || u.ho_ten.toLowerCase().includes(q) || u.email.toLowerCase().includes(q) || (u.phong_ban?.ten_phong_ban ?? '').toLowerCase().includes(q);
  });
  const userPagination = usePagination(filteredUsers, 8);
  const logPagination = usePagination(logs, 10);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0C2B64] to-[#0B3B8C] text-white flex items-center justify-center shadow-sm shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0C2B64]">Quản trị Hệ thống</h1>
          <p className="text-xs text-[#0C2B64]/70 font-medium">Quản lý nhân sự, phân quyền RBAC, lịch làm việc và các cấu hình hệ thống</p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[{ id: 'users', label: 'Nhân sự & Phân quyền', icon: Users }, { id: 'schedules', label: 'Lịch làm việc & Ngày nghỉ', icon: CalendarDays }, { id: 'catalog', label: 'Phòng ban & Cấu hình', icon: Building2 }, { id: 'logs', label: 'Nhật ký Hệ thống (Audit Log)', icon: History }].map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.id} type="button" onClick={() => setTab(item.id as 'users' | 'catalog' | 'schedules' | 'logs')} className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-colors ${tab === item.id ? 'bg-[#0B3B8C] text-white shadow-sm' : 'bg-white/95 border border-blue-100 text-[#0C2B64] hover:bg-blue-50'}`}>
              <Icon className="w-4 h-4" /> <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 bg-white/95 rounded-2xl border border-blue-100/80 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 font-extrabold text-sm text-[#0C2B64]"><Users className="w-4 h-4 text-[#0B3B8C]" /> <span>Danh sách nhân sự</span></div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2" />
                  <input value={userSearch} onChange={(e) => setUserSearch(e.target.value)} placeholder="Tìm kiếm..." className="rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 py-1.5 text-xs" />
                </div>
                <button type="button" onClick={() => setShowAddUser(true)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-xs font-extrabold shadow-sm transition-all"><Plus className="w-3.5 h-3.5" /> Thêm nhân sự</button>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
                  <tr><th className="px-4 py-3 w-10">#</th><th className="px-4 py-3">Họ và tên</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Phòng ban</th><th className="px-3 py-3">Vai trò</th><th className="px-3 py-3 text-center">Trạng thái</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {userPagination.pagedItems.map((u, idx) => {
                    const roleCls = ROLE_PILL[u.vai_tro_he_thong] ?? 'bg-slate-100 text-slate-700';
                    const isActive = u.trang_thai === 'HOAT_DONG';
                    return (
                      <tr key={u.ma_nguoi_dung} onClick={() => handleSelectUser(u)} className={`cursor-pointer ${selectedUser?.ma_nguoi_dung === u.ma_nguoi_dung ? 'bg-blue-50/70' : 'hover:bg-blue-50/30'}`}>
                        <td className="px-4 py-3 text-slate-400">{(userPagination.page - 1) * userPagination.pageSize + idx + 1}</td>
                        <td className="px-4 py-3 font-bold text-[#0F172A]">{u.ho_ten}</td>
                        <td className="px-3 py-3 text-slate-600">{u.email}</td>
                        <td className="px-3 py-3 text-slate-600">{u.phong_ban?.ten_phong_ban ?? u.ma_phong_ban ?? '—'}</td>
                        <td className="px-3 py-3"><span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${roleCls}`}>{getRoleLabel(u.vai_tro_he_thong)}</span></td>
                        <td className="px-3 py-3 text-center">
                          <button type="button" onClick={(e) => { e.stopPropagation(); void handleToggleLock(u); }} className={`w-10 h-5 rounded-full p-0.5 inline-flex items-center ${isActive ? 'bg-[#16A34A] justify-end' : 'bg-slate-300 justify-start'}`}>
                            <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right space-x-1 whitespace-nowrap">
                          <button type="button" onClick={(e) => { e.stopPropagation(); handleSelectUser(u); }} className="p-1.5 rounded-lg bg-blue-50 text-[#1D7AFC]"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={(e) => { e.stopPropagation(); void handleToggleLock(u); }} className="p-1.5 rounded-lg bg-slate-100 text-slate-600">{isActive ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}</button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={userPagination.page}
              pageSize={userPagination.pageSize}
              totalItems={userPagination.totalItems}
              onPageChange={userPagination.setPage}
              itemLabel="nhân sự"
            />
          </div>

          <div className="lg:col-span-4 bg-white/95 rounded-2xl border border-blue-100/80 p-5 shadow-sm">
            {selectedUser && (
              <div className="space-y-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A] border-b border-slate-100 pb-3"><Shield className="w-4 h-4 text-[#1D7AFC]" /> <span>Thông tin chi tiết</span></div>
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#1D7AFC] to-[#0D5CE8] text-white text-base font-bold flex items-center justify-center">{getInitials(selectedUser.ho_ten)}</div>
                  <div><div className="font-bold text-sm text-[#0F172A]">{selectedUser.ho_ten}</div><div className="text-slate-500">{selectedUser.email}</div></div>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Phòng ban</label>
                  <select value={editDept} onChange={(e) => setEditDept(e.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 font-medium">
                    <option value="">-- Chưa gắn phòng ban --</option>
                    {depts.map((d) => <option key={d.ma_phong_ban} value={d.ma_phong_ban}>{d.ten_phong_ban}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Vai trò hệ thống *</label>
                  <select value={editRole} onChange={(e) => setEditRole(e.target.value as VaiTroHeThong)} className="w-full rounded-xl border border-slate-200 px-3 py-2 font-bold">
                    <option value="ADMIN">{getRoleLabel('ADMIN')} (ADMIN)</option>
                    <option value="LANH_DAO">{getRoleLabel('LANH_DAO')} (LANH_DAO)</option>
                    <option value="DIEU_PHOI">{getRoleLabel('DIEU_PHOI')} (DIEU_PHOI)</option>
                    <option value="THUC_THI">{getRoleLabel('THUC_THI')} (THUC_THI)</option>
                    <option value="NGUOI_YEU_CAU">{getRoleLabel('NGUOI_YEU_CAU')} (NGUOI_YEU_CAU)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-2">
                  <button type="button" onClick={() => handleSelectUser(selectedUser)} className="py-2 rounded-xl border border-slate-200 font-semibold inline-flex items-center justify-center gap-1"><RotateCcw className="w-3.5 h-3.5" /> Đặt lại</button>
                  <button type="button" onClick={() => void handleSaveSelectedUser()} className="py-2 rounded-xl bg-[#0B3B8C] hover:bg-[#0C2B64] text-white font-bold inline-flex items-center justify-center gap-1"><Save className="w-3.5 h-3.5" /> Lưu thay đổi</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'schedules' && <AdminSchedulesTab users={users} schedules={schedules} phamVi={phamVi} setPhamVi={setPhamVi} maNguoiDungLich={maNguoiDungLich} setMaNguoiDungLich={setMaNguoiDungLich} loaiNgay={loaiNgay} setLoaiNgay={setLoaiNgay} tuNgay={tuNgay} setTuNgay={setTuNgay} denNgay={denNgay} setDenNgay={setDenNgay} ghiChuLich={ghiChuLich} setGhiChuLich={setGhiChuLich} onCreate={(e) => void handleCreateSchedule(e)} onDelete={(id) => void handleDeleteSchedule(id)} />}

      {tab === 'catalog' && (
        <div className="space-y-5">
          <div className="bg-white/95 rounded-2xl border border-blue-100/80 p-5 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-sm text-[#0C2B64] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#0B3B8C]" />
                  <span>Tùy biến Tên hiển thị Vai trò theo Đơn vị</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Đổi tên hiển thị vai trò để phù hợp với Cơ quan Nhà nước, Doanh nghiệp, Trường học... mà không thay đổi quyền hệ thống.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROLE_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setDraftRoleLabels(preset.values)}
                    className="px-2.5 py-1.5 rounded-lg border border-blue-200 bg-blue-50/60 hover:bg-blue-100 text-[11px] font-bold text-[#0B3B8C] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
              {(['ADMIN', 'LANH_DAO', 'DIEU_PHOI', 'THUC_THI', 'NGUOI_YEU_CAU'] as VaiTroHeThong[]).map((role) => (
                <div key={role}>
                  <label className="block font-bold text-[#0C2B64] mb-1">{role}</label>
                  <input
                    value={draftRoleLabels[role]}
                    onChange={(e) =>
                      setDraftRoleLabels((prev) => ({ ...prev, [role]: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs font-semibold text-[#0C2B64] focus:bg-white focus:border-[#0B3B8C] focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={savingRoleLabels}
                onClick={async () => {
                  setSavingRoleLabels(true);
                  try {
                    await adminApi.updateRoleLabels(draftRoleLabels);
                    await refreshRoleLabels();
                    pushToast('Đã lưu tên hiển thị vai trò theo đơn vị', 'success');
                  } catch (err) {
                    pushToast(extractApiErrorMessage(err), 'error');
                  } finally {
                    setSavingRoleLabels(false);
                  }
                }}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-xs font-extrabold shadow-sm transition-all"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingRoleLabels ? 'Đang lưu...' : 'Lưu tên vai trò'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white/95 rounded-2xl border border-blue-100/80 p-5 shadow-sm space-y-3">
              <h3 className="font-extrabold text-sm text-[#0C2B64] flex items-center gap-2"><Building2 className="w-4 h-4 text-[#0B3B8C]" /> Danh mục Phòng ban</h3>
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.createDepartment({
                      ma_phong_ban: newDeptCode.trim().toUpperCase(),
                      ten_phong_ban: newDeptName.trim()
                    });
                    pushToast('Đã thêm phòng ban mới', 'success');
                    setNewDeptCode('');
                    setNewDeptName('');
                    void loadAll();
                  } catch (err) {
                    pushToast(extractApiErrorMessage(err), 'error');
                  }
                }}
                className="flex flex-col sm:flex-row gap-2 text-xs"
              >
                <input
                  required
                  minLength={2}
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  placeholder="Mã (VD: PB-KT)"
                  className="w-full sm:w-28 rounded-xl border border-slate-200 px-2.5 py-1.5 uppercase font-semibold"
                />
                <input
                  required
                  minLength={2}
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  placeholder="Tên phòng ban mới..."
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 px-2.5 py-1.5"
                />
                <button
                  type="submit"
                  className="w-full sm:w-auto justify-center px-3 py-1.5 rounded-xl bg-[#0B3B8C] hover:bg-[#0C2B64] text-white font-bold inline-flex items-center gap-1 shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm
                </button>
              </form>
              <ul className="divide-y divide-slate-100 text-xs">{depts.map((d) => <li key={d.ma_phong_ban} className="py-2.5 flex justify-between"><span className="font-semibold text-[#0C2B64]">{d.ten_phong_ban}</span><span className="px-2 py-0.5 rounded bg-blue-50 text-[#0B3B8C] font-bold">{d.ma_phong_ban}</span></li>)}</ul>
            </div>
            <div className="bg-white/95 rounded-2xl border border-blue-100/80 p-5 shadow-sm">
              <h3 className="font-extrabold text-sm text-[#0C2B64] mb-3 flex items-center gap-2"><Settings className="w-4 h-4 text-[#0B3B8C]" /> Tham số Hệ thống</h3>
              <ul className="divide-y divide-slate-100 text-xs">
                {configs
                  .filter((c) => !c.ma_cau_hinh.startsWith('ROLE_LABEL_'))
                  .map((c) => {
                    const isEditing = editingCfgCode === c.ma_cau_hinh;
                    return (
                      <li key={c.ma_cau_hinh} className="py-2.5 flex items-center justify-between gap-3">
                        <span className="font-semibold text-[#0C2B64]">{c.ten_tham_so || c.ma_cau_hinh}</span>
                        {isEditing ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              value={editingCfgVal}
                              onChange={(e) => setEditingCfgVal(e.target.value)}
                              className="w-24 rounded-lg border border-blue-300 px-2 py-1 text-xs font-bold text-[#0B3B8C]"
                            />
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await adminApi.updateConfig(c.ma_cau_hinh, editingCfgVal);
                                  pushToast('Đã cập nhật tham số hệ thống', 'success');
                                  setEditingCfgCode(null);
                                  void loadAll();
                                } catch (err) {
                                  pushToast(extractApiErrorMessage(err), 'error');
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-[#16A34A] text-white font-bold"
                            >
                              Lưu
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCfgCode(null)}
                              className="px-2 py-1 rounded-lg bg-slate-100 text-slate-600 font-semibold"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-[#0B3B8C]">{c.gia_tri}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCfgCode(c.ma_cau_hinh);
                                setEditingCfgVal(c.gia_tri);
                              }}
                              className="p-1 rounded-lg bg-blue-50 text-[#1D7AFC] hover:bg-blue-100"
                              title="Sửa tham số"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </div>
          </div>

          <div className="bg-white/95 rounded-2xl border border-blue-100/80 p-5 shadow-sm space-y-4">
            <div>
              <h3 className="font-extrabold text-sm text-[#0C2B64] flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#0B3B8C]" />
                <span>Danh mục Nhóm & Loại công việc (SLA chuẩn)</span>
              </h3>
              <div className="mt-2 rounded-xl bg-blue-50/80 border border-blue-200 px-3.5 py-2.5 text-xs text-[#0C2B64] leading-relaxed">
                <strong>Hướng dẫn thao tác:</strong> <strong>Khung 1 (bên trái)</strong> dùng để tạo <em>Nhóm công việc lớn</em> (VD: Mã <code className="font-mono bg-white px-1 rounded">NCV-KN</code>, Tên <em>Chương trình khởi nghiệp</em>). <strong>Khung 2 (bên phải)</strong> dùng để thêm <em>Loại công việc chi tiết</em> (VD: Mã <code className="font-mono bg-white px-1 rounded">LCV-009</code>, chọn Nhóm cha, Tên loại và Giờ SLA chuẩn) — loại công việc mới sẽ tự hiển thị ở mục Tạo Phiếu & Tạo Công việc.
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.createWorkGroup({
                      ma_nhom: newGroupCode.trim().toUpperCase(),
                      ten_nhom: newGroupName.trim()
                    });
                    pushToast('Đã thêm nhóm công việc mới', 'success');
                    setNewGroupCode('');
                    setNewGroupName('');
                    void loadAll();
                  } catch (err) {
                    pushToast(extractApiErrorMessage(err), 'error');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80"
              >
                <div className="sm:col-span-4">
                  <label className="block font-bold text-slate-700 mb-1">Mã nhóm *</label>
                  <input required minLength={2} value={newGroupCode} onChange={(e) => setNewGroupCode(e.target.value)} placeholder="VD: NCV-KN" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold" />
                </div>
                <div className="sm:col-span-5">
                  <label className="block font-bold text-slate-700 mb-1">Tên nhóm công việc *</label>
                  <input required minLength={2} value={newGroupName} onChange={(e) => setNewGroupName(e.target.value)} placeholder="VD: Khởi nghiệp..." className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5" />
                </div>
                <div className="sm:col-span-3">
                  <button type="submit" className="w-full inline-flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B3B8C] hover:bg-[#0C2B64] text-white font-bold">
                    <Plus className="w-3.5 h-3.5" /> Thêm nhóm
                  </button>
                </div>
              </form>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    await adminApi.createWorkType({
                      ma_loai: newTypeCode.trim().toUpperCase(),
                      ma_nhom: newTypeGroup,
                      ten_loai: newTypeName.trim(),
                      dinh_muc_gio_chuan: Number(newTypeSla) || 24
                    });
                    pushToast('Đã thêm loại công việc mới', 'success');
                    setNewTypeCode('');
                    setNewTypeName('');
                    void loadAll();
                  } catch (err) {
                    pushToast(extractApiErrorMessage(err), 'error');
                  }
                }}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 text-xs items-end bg-slate-50/70 p-3.5 rounded-xl border border-slate-200/80"
              >
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">Mã loại *</label>
                  <input required minLength={2} value={newTypeCode} onChange={(e) => setNewTypeCode(e.target.value)} placeholder="VD: LCV-007" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold" />
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">Thuộc nhóm *</label>
                  <select required value={newTypeGroup} onChange={(e) => setNewTypeGroup(e.target.value)} className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 font-medium">
                    {workGroups.map((g) => <option key={g.ma_nhom} value={g.ma_nhom}>{g.ten_nhom}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="block font-bold text-slate-700 mb-1">Tên loại việc *</label>
                  <input required minLength={2} value={newTypeName} onChange={(e) => setNewTypeName(e.target.value)} placeholder="Tên loại..." className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5" />
                </div>
                <div className="sm:col-span-1">
                  <label className="block font-bold text-slate-700 mb-1">SLA(h)</label>
                  <input type="number" min={1} max={2000} value={newTypeSla} onChange={(e) => setNewTypeSla(Number(e.target.value))} title="Định mức SLA (giờ)" className="w-full rounded-lg border border-slate-200 bg-white px-1.5 py-1.5 text-center font-semibold" />
                </div>
                <div className="sm:col-span-2">
                  <button type="submit" className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold">
                    <Plus className="w-3.5 h-3.5" /> Thêm loại
                  </button>
                </div>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {workGroups.map((g) => (
                <div key={g.ma_nhom} className="rounded-xl border border-slate-200 p-3 bg-slate-50/40 space-y-2">
                  <div className="font-bold text-xs text-[#0C2B64] flex items-center justify-between border-b border-slate-200 pb-1.5">
                    <span>{g.ten_nhom}</span>
                    <span className="text-[11px] font-mono text-slate-500">{g.ma_nhom}</span>
                  </div>
                  <ul className="space-y-1.5 text-xs">
                    {g.loai_cong_viecs.length === 0 && <li className="text-slate-400 italic">Chưa có loại việc</li>}
                    {g.loai_cong_viecs.map((t) => (
                      <li key={t.ma_loai} className="flex items-center justify-between gap-2 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-800 truncate">{t.ten_loai}</div>
                          <div className="text-[10px] text-slate-500">{t.ma_loai} • SLA {t.dinh_muc_gio_chuan ?? 24}h</div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Xóa loại công việc "${t.ten_loai}"?`)) return;
                            try {
                              await adminApi.deleteWorkType(t.ma_loai);
                              pushToast('Đã xóa loại công việc', 'success');
                              void loadAll();
                            } catch (err) {
                              pushToast(extractApiErrorMessage(err), 'error');
                            }
                          }}
                          className="p-1 rounded text-red-500 hover:bg-red-50"
                          title="Xóa loại công việc"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'logs' && (
        <div className="bg-white/95 rounded-2xl border border-blue-100/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
                <tr><th className="px-4 py-3">Thời gian</th><th className="px-4 py-3">Người thực hiện</th><th className="px-4 py-3">Hành động</th><th className="px-4 py-3">Bảng / Bản ghi</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logPagination.pagedItems.map((l) => (
                  <tr key={l.ma_log}><td className="px-4 py-2.5 text-slate-500">{l.thoi_gian.slice(0, 19).replace('T', ' ')}</td><td className="px-4 py-2.5 font-semibold">{l.ma_nguoi_dung ?? 'SYSTEM'} ({l.vai_tro ?? '—'})</td><td className="px-4 py-2.5">{l.hanh_dong}</td><td className="px-4 py-2.5 text-slate-500">{l.bang_tac_dong} • {l.ma_ban_ghi}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar
            page={logPagination.page}
            pageSize={logPagination.pageSize}
            totalItems={logPagination.totalItems}
            onPageChange={logPagination.setPage}
            itemLabel="nhật ký"
          />
        </div>
      )}

      <AdminAddUserModal open={showAddUser} onClose={() => setShowAddUser(false)} onSubmit={(e) => void handleCreateUser(e)} depts={depts} newName={newName} setNewName={setNewName} newEmail={newEmail} setNewEmail={setNewEmail} newPass={newPass} setNewPass={setNewPass} newDept={newDept} setNewDept={setNewDept} newRole={newRole} setNewRole={setNewRole} />
    </div>
  );
}
