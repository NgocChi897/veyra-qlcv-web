import { ApiSuccessResponse, apiClient } from '../../lib/apiClient';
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

export const adminApi = {
  async fetchAll(): Promise<{
    users: UserProfile[];
    departments: DepartmentItem[];
    workGroups: WorkGroupItem[];
    configs: SystemConfigItem[];
    schedules: ScheduleItem[];
    logs: AuditLogItem[];
  }> {
    const [uRes, mRes, sRes, lRes] = await Promise.all([
      apiClient.get<ApiSuccessResponse<UserProfile[]>>('/catalog/users'),
      apiClient.get<
        ApiSuccessResponse<{
          phongBans?: DepartmentItem[];
          cauHinhs?: SystemConfigItem[];
          departments?: DepartmentItem[];
          configs?: SystemConfigItem[];
          workGroups?: WorkGroupItem[];
          nhomCongViecs?: Array<{ ma_nhom: string; ten_nhom: string }>;
          loaiCongViecs?: WorkGroupItem['loai_cong_viecs'];
        }>
      >('/catalog/metadata'),
      apiClient.get<ApiSuccessResponse<ScheduleItem[]>>('/catalog/schedules'),
      apiClient.get<ApiSuccessResponse<AuditLogItem[]>>('/reports/audit-logs')
    ]);
    const meta = mRes.data.data;
    const workGroups =
      meta.workGroups ??
      (meta.nhomCongViecs ?? []).map((g) => ({
        ...g,
        loai_cong_viecs: (meta.loaiCongViecs ?? []).filter((t) => t.ma_nhom === g.ma_nhom)
      }));
    return {
      users: uRes.data.data,
      departments: meta.phongBans ?? meta.departments ?? [],
      workGroups,
      configs: meta.cauHinhs ?? meta.configs ?? [],
      schedules: sRes.data.data,
      logs: lRes.data.data
    };
  },

  async updateUser(
    maNguoiDung: string,
    payload: { vai_tro_he_thong?: VaiTroHeThong; ma_phong_ban?: string | null; trang_thai?: string }
  ): Promise<void> {
    await apiClient.patch(`/catalog/users/${maNguoiDung}`, payload);
  },

  async createUser(payload: {
    ho_ten: string;
    email: string;
    mat_khau: string;
    vai_tro_he_thong: VaiTroHeThong;
    ma_phong_ban?: string;
    gio_lam_chuan_ngay: number;
  }): Promise<void> {
    await apiClient.post('/catalog/users', payload);
  },

  async createSchedule(payload: {
    pham_vi: 'TOAN_CONG_TY' | 'CA_NHAN';
    ma_nguoi_dung: string | null;
    loai_ngay: 'NGHI_LE' | 'NGHI_PHEP' | 'CONG_TAC' | 'TANG_CA';
    tu_ngay: string;
    den_ngay: string;
    gio_dieu_chinh_ngay: number;
    ghi_chu: string | null;
  }): Promise<void> {
    await apiClient.post('/catalog/schedules', payload);
  },

  async deleteSchedule(maLich: string): Promise<void> {
    await apiClient.delete(`/catalog/schedules/${maLich}`);
  },

  async updateRoleLabels(labels: RoleLabelsMap): Promise<RoleLabelsMap> {
    const res = await apiClient.put<ApiSuccessResponse<RoleLabelsMap>>('/catalog/role-labels', labels);
    return res.data.data;
  },

  async createDepartment(payload: { ma_phong_ban: string; ten_phong_ban: string }): Promise<void> {
    await apiClient.post('/catalog/departments', payload);
  },

  async updateConfig(code: string, giaTri: string): Promise<void> {
    await apiClient.patch(`/catalog/configs/${code}`, { gia_tri: giaTri });
  },

  async createWorkGroup(payload: { ma_nhom: string; ten_nhom: string }): Promise<void> {
    await apiClient.post('/catalog/work-groups', payload);
  },

  async createWorkType(payload: {
    ma_loai: string;
    ma_nhom: string;
    ten_loai: string;
    dinh_muc_gio_chuan: number;
  }): Promise<void> {
    await apiClient.post('/catalog/work-types', payload);
  },

  async deleteWorkType(maLoai: string): Promise<void> {
    await apiClient.delete(`/catalog/work-types/${maLoai}`);
  }
};
