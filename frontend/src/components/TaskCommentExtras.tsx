import {
  Copy,
  Download,
  Forward,
  Image as ImageIcon,
  Info,
  Pin,
  PinOff,
  Reply,
  RotateCcw,
  Send,
  X
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useToast } from '../app/ToastContext';
import { ApiSuccessResponse, apiClient, extractApiErrorMessage } from '../lib/apiClient';
import type { CommentItem, TaskItem } from '../types/qlcv';

export function resolveChatFileUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

interface CommentActionsMenuProps {
  comment: CommentItem;
  canRecall: boolean;
  isMe: boolean;
  onReply: () => void;
  onForward: () => void;
  onPin: () => void;
  onCopyText: () => void;
  onCopyImage: () => void;
  onDownload: () => void;
  onDetail: () => void;
  onRecall: () => void;
  onClose: () => void;
}

export function CommentActionsMenu({
  comment,
  canRecall,
  isMe,
  onReply,
  onForward,
  onPin,
  onCopyText,
  onCopyImage,
  onDownload,
  onDetail,
  onRecall,
  onClose
}: CommentActionsMenuProps) {
  return (
    <div
      className={`fixed inset-x-4 bottom-4 z-40 sm:inset-auto sm:absolute sm:top-7 sm:z-30 sm:w-52 bg-white rounded-2xl sm:rounded-xl shadow-2xl sm:shadow-xl border border-slate-200 py-2 sm:py-1.5 text-xs text-slate-700 ${
        isMe ? 'sm:right-0' : 'sm:left-0'
      }`}
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => {
          onReply();
          onClose();
        }}
        className="w-full px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 text-left font-medium"
      >
        <Reply className="w-3.5 h-3.5 text-[#0B3B8C]" />
        <span>Trả lời</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onForward();
          onClose();
        }}
        className="w-full px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 text-left font-medium"
      >
        <Forward className="w-3.5 h-3.5 text-[#0B3B8C]" />
        <span>Chuyển tiếp sang việc khác</span>
      </button>

      <button
        type="button"
        onClick={() => {
          onPin();
          onClose();
        }}
        className="w-full px-3.5 py-2 hover:bg-blue-50 flex items-center gap-2.5 text-left font-medium"
      >
        {comment.da_ghim ? (
          <>
            <PinOff className="w-3.5 h-3.5 text-amber-600" />
            <span>Bỏ ghim tin nhắn</span>
          </>
        ) : (
          <>
            <Pin className="w-3.5 h-3.5 text-amber-600" />
            <span>Ghim tin nhắn</span>
          </>
        )}
      </button>

      <div className="my-1 border-t border-slate-100" />

      {comment.noi_dung && (
        <button
          type="button"
          onClick={() => {
            onCopyText();
            onClose();
          }}
          className="w-full px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-left"
        >
          <Copy className="w-3.5 h-3.5 text-slate-500" />
          <span>Copy tin nhắn</span>
        </button>
      )}

      {comment.tep_dinh_kem_url && comment.loai_tep === 'IMAGE' && (
        <button
          type="button"
          onClick={() => {
            onCopyImage();
            onClose();
          }}
          className="w-full px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-left"
        >
          <ImageIcon className="w-3.5 h-3.5 text-slate-500" />
          <span>Copy hình ảnh</span>
        </button>
      )}

      {comment.tep_dinh_kem_url && (
        <button
          type="button"
          onClick={() => {
            onDownload();
            onClose();
          }}
          className="w-full px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-left"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Lưu về máy</span>
        </button>
      )}

      <button
        type="button"
        onClick={() => {
          onDetail();
          onClose();
        }}
        className="w-full px-3.5 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-left"
      >
        <Info className="w-3.5 h-3.5 text-slate-500" />
        <span>Xem chi tiết</span>
      </button>

      {canRecall && (
        <>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={() => {
              onRecall();
              onClose();
            }}
            className="w-full px-3.5 py-2 hover:bg-red-50 text-red-600 flex items-center gap-2.5 text-left font-semibold"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thu hồi</span>
          </button>
        </>
      )}
    </div>
  );
}

export function CommentDetailModal({
  comment,
  onClose
}: {
  comment: CommentItem | null;
  onClose: () => void;
}) {
  if (!comment) return null;
  const acks = Array.isArray(comment.nguoi_xac_nhan) ? comment.nguoi_xac_nhan : [];

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden text-xs">
        <div className="px-4 py-3 bg-[#0B3B8C] text-white flex items-center justify-between font-bold text-sm">
          <span>Chi tiết tin nhắn</span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-2.5 text-slate-700">
          <div>
            <span className="text-slate-400">Mã tin nhắn:</span>{' '}
            <strong className="text-[#0C2B64]">{comment.ma_binh_luan}</strong>
          </div>
          <div>
            <span className="text-slate-400">Người gửi:</span>{' '}
            <strong>{comment.nguoi_dung.ho_ten}</strong> ({comment.nguoi_dung.vai_tro_he_thong})
          </div>
          <div>
            <span className="text-slate-400">Thời gian:</span>{' '}
            <strong>{comment.ngay_tao.replace('T', ' ').slice(0, 19)}</strong>
          </div>
          <div>
            <span className="text-slate-400">Trạng thái ghim:</span>{' '}
            <strong>{comment.da_ghim ? 'Đang ghim' : 'Bình thường'}</strong>
          </div>
          {comment.ten_tep && (
            <div>
              <span className="text-slate-400">Tệp đính kèm:</span>{' '}
              <strong>
                {comment.ten_tep} ({comment.loai_tep})
              </strong>
            </div>
          )}
          <div>
            <span className="text-slate-400">Đã xác nhận 👍 ({acks.length}):</span>{' '}
            <span>{acks.length > 0 ? acks.map((a) => a.ho_ten).join(', ') : 'Chưa có'}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CommentForwardModal({
  comment,
  currentTaskId,
  onClose,
  onForwarded
}: {
  comment: CommentItem | null;
  currentTaskId: string;
  onClose: () => void;
  onForwarded: () => void;
}) {
  const { pushToast } = useToast();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [targetTaskId, setTargetTaskId] = useState('');
  const [forwarding, setForwarding] = useState(false);

  useEffect(() => {
    if (!comment) return;
    apiClient
      .get<ApiSuccessResponse<TaskItem[]>>('/planning/tasks')
      .then((res) => {
        const list = res.data.data.filter((t) => t.ma_cong_viec !== currentTaskId);
        setTasks(list);
        if (list[0]) setTargetTaskId(list[0].ma_cong_viec);
      })
      .catch(() => {
        setTasks([]);
      });
  }, [comment, currentTaskId]);

  if (!comment) return null;

  const handleForward = async () => {
    if (!targetTaskId) return;
    setForwarding(true);
    try {
      const prefix = `[Chuyển tiếp từ ${currentTaskId} — ${comment.nguoi_dung.ho_ten}]`;
      const bodyText = comment.noi_dung ? `${prefix}\n${comment.noi_dung}` : prefix;
      await apiClient.post('/tracking/comments', {
        ma_cong_viec: targetTaskId,
        noi_dung: bodyText,
        tep_dinh_kem_url: comment.tep_dinh_kem_url ?? null,
        ten_tep: comment.ten_tep ?? null,
        loai_tep: comment.loai_tep ?? null
      });
      pushToast(`Đã chuyển tiếp sang công việc ${targetTaskId}`, 'success');
      onForwarded();
      onClose();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setForwarding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden text-xs">
        <div className="px-4 py-3 bg-[#0B3B8C] text-white flex items-center justify-between font-bold text-sm">
          <span>Chuyển tiếp sang công việc khác</span>
          <button type="button" onClick={onClose} className="p-1 rounded hover:bg-white/15">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-4 space-y-3">
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 line-clamp-3">
            {comment.noi_dung || comment.ten_tep || 'Tệp đính kèm'}
          </div>
          <div>
            <label className="block font-bold text-[#0C2B64] mb-1">Chọn công việc nhận *</label>
            <select
              value={targetTaskId}
              onChange={(e) => setTargetTaskId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-[#0C2B64]"
            >
              {tasks.map((t) => (
                <option key={t.ma_cong_viec} value={t.ma_cong_viec}>
                  {t.ma_cong_viec} — {t.ten_cong_viec}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600"
            >
              Hủy
            </button>
            <button
              type="button"
              disabled={!targetTaskId || forwarding}
              onClick={() => void handleForward()}
              className="px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#C2410C] text-white font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{forwarding ? 'Đang chuyển...' : 'Chuyển tiếp'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
