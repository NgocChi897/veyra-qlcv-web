import { History, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../app/ToastContext';
import { PaginationBar, usePagination } from '../../components/PaginationBar';
import { ApiSuccessResponse, apiClient, extractApiErrorMessage } from '../../lib/apiClient';
import type { AuditLogItem } from '../../types/qlcv';

export function AuditLogsPage() {
  const { pushToast } = useToast();
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiSuccessResponse<AuditLogItem[]>>('/reports/audit-logs');
      setLogs(res.data.data);
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const logPagination = usePagination(logs, 10);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0C2B64] to-[#0B3B8C] text-white flex items-center justify-center shadow-sm shrink-0">
            <History className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-[#0C2B64]">Nhật ký Hệ thống (Audit Log)</h1>
            <p className="text-xs text-[#0C2B64]/70 font-medium">
              Theo dõi toàn bộ dấu vết thao tác và thay đổi dữ liệu phục vụ kiểm tra, giám sát
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadLogs()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-blue-200 text-xs font-bold text-[#0C2B64] shadow-sm hover:bg-blue-50 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#0B3B8C]' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      <div className="bg-white/95 rounded-2xl border border-blue-100/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] text-slate-500 font-semibold border-b border-slate-100">
              <tr>
                <th className="px-4 py-3.5">Thời gian</th>
                <th className="px-4 py-3.5">Người thực hiện</th>
                <th className="px-4 py-3.5">Hành động</th>
                <th className="px-4 py-3.5">Bảng / Bản ghi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logPagination.pagedItems.map((l) => (
                <tr key={l.ma_log} className="hover:bg-blue-50/30">
                  <td className="px-4 py-3 text-slate-500 whitespace-nowrap">
                    {l.thoi_gian.slice(0, 19).replace('T', ' ')}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#0C2B64]">
                    {l.ma_nguoi_dung ?? 'SYSTEM'} ({l.vai_tro ?? '—'})
                  </td>
                  <td className="px-4 py-3 text-slate-700">{l.hanh_dong}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {l.bang_tac_dong} • {l.ma_ban_ghi}
                  </td>
                </tr>
              ))}
              {logs.length === 0 && !loading && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-slate-400">
                    Chưa có nhật ký hoạt động nào.
                  </td>
                </tr>
              )}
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
    </div>
  );
}
