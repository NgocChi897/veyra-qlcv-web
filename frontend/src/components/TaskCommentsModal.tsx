import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  FileText,
  Image as ImageIcon,
  MessageSquare,
  Mic,
  Paperclip,
  Send,
  Square,
  X
} from 'lucide-react';
import { useAuth } from '../app/AuthContext';
import { useSocket } from '../app/SocketContext';
import { useToast } from '../app/ToastContext';
import { ApiSuccessResponse, apiClient, extractApiErrorMessage } from '../lib/apiClient';
import type { CommentItem, TaskItem } from '../types/qlcv';
import { PriorityBadge, TaskStatusBadge } from './StatusBadge';

type AttachmentType = 'IMAGE' | 'AUDIO' | 'FILE';

interface PendingAttachment {
  url: string;
  fileName: string;
  fileType: AttachmentType;
}

function detectAttachmentType(mimeType: string, fileName: string): AttachmentType {
  if (mimeType.startsWith('image/')) return 'IMAGE';
  if (mimeType.startsWith('audio/') || /\.(mp3|wav|ogg|m4a|webm)$/i.test(fileName)) return 'AUDIO';
  return 'FILE';
}

function resolveFileUrl(url: string): string {
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api/v1';
  const origin = apiBase.replace(/\/api\/v1\/?$/, '');
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

export function TaskCommentsModal({
  task,
  onClose
}: {
  task: TaskItem;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { lastEventTick } = useSocket();
  const { pushToast } = useToast();

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [noiDung, setNoiDung] = useState('');
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [attachment, setAttachment] = useState<PendingAttachment | null>(null);

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadComments = useCallback(async () => {
    try {
      const res = await apiClient.get<ApiSuccessResponse<CommentItem[]>>(
        `/tracking/comments/${task.ma_cong_viec}`
      );
      setComments(res.data.data);
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    }
  }, [task.ma_cong_viec, pushToast]);

  useEffect(() => {
    void loadComments();
  }, [loadComments, lastEventTick]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments.length]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) window.clearInterval(recordTimerRef.current);
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const uploadSingleFile = async (file: File): Promise<PendingAttachment | null> => {
    setUploading(true);
    try {
      const form = new FormData();
      form.append('file', file);
      const res = await apiClient.post<
        ApiSuccessResponse<{ url: string; fileName: string; mimeType: string }>
      >('/uploads', form, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const data = res.data.data;
      return {
        url: data.url,
        fileName: data.fileName || file.name,
        fileType: detectAttachmentType(data.mimeType || file.type, data.fileName || file.name)
      };
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const uploaded = await uploadSingleFile(file);
    if (uploaded) setAttachment(uploaded);
  };

  const handlePaste = async (e: React.ClipboardEvent<HTMLInputElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;
    for (const item of Array.from(items)) {
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          e.preventDefault();
          const namedFile = new File([file], `anh_dan_${Date.now()}.png`, { type: file.type });
          const uploaded = await uploadSingleFile(namedFile);
          if (uploaded) setAttachment(uploaded);
          break;
        }
      }
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      mediaRecorderRef.current?.stop();
      if (recordTimerRef.current) {
        window.clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      setRecording(false);
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      pushToast('Trình duyệt không hỗ trợ ghi âm trực tiếp. Hãy dùng nút đính kèm file âm thanh.', 'error');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        if (blob.size < 200) return;
        const audioFile = new File([blob], `ghiam_${Date.now()}.webm`, {
          type: blob.type || 'audio/webm'
        });
        const uploaded = await uploadSingleFile(audioFile);
        if (uploaded) {
          setAttachment(uploaded);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecordSeconds(0);
      setRecording(true);
      recordTimerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      pushToast('Không thể truy cập Micro. Vui lòng cấp quyền Micro trên trình duyệt.', 'error');
    }
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noiDung.trim() && !attachment) return;
    setSending(true);
    try {
      await apiClient.post('/tracking/comments', {
        ma_cong_viec: task.ma_cong_viec,
        noi_dung: noiDung.trim(),
        tep_dinh_kem_url: attachment?.url ?? null,
        ten_tep: attachment?.fileName ?? null,
        loai_tep: attachment?.fileType ?? null
      });
      setNoiDung('');
      setAttachment(null);
      void loadComments();
    } catch (err) {
      pushToast(extractApiErrorMessage(err), 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-[1px] flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 flex flex-col max-h-[88vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-r from-[#0C2B64] via-[#0B3B8C] to-[#0A2558] text-white flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs text-sky-200">
              <MessageSquare className="w-3.5 h-3.5" />
              <span>{task.ma_cong_viec} • Trao đổi công việc trực tiếp</span>
            </div>
            <h3 className="font-extrabold text-sm sm:text-base mt-0.5">{task.ten_cong_viec}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Task meta bar */}
        <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center gap-2 text-xs">
          <TaskStatusBadge status={task.trang_thai} />
          <PriorityBadge priority={task.muc_do_uu_tien} />
          <span className="text-slate-600">
            Hạn chót: <strong>{task.deadline.slice(0, 10)}</strong> • Tiến độ:{' '}
            <strong className="text-[#0B3B8C]">{task.phan_tram_hoan_thanh}%</strong>
          </span>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#EFF4FA]">
          {comments.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-500 space-y-1">
              <p className="font-semibold text-[#0C2B64]">Chưa có trao đổi nào trong công việc này.</p>
              <p>Gửi tin nhắn, dán ảnh (Ctrl+V), đính kèm tài liệu hoặc ghi âm trực tiếp ngay tại đây!</p>
            </div>
          ) : (
            comments.map((c) => {
              const isMe = c.ma_nguoi_dung === user?.ma_nguoi_dung;
              const fileHref = c.tep_dinh_kem_url ? resolveFileUrl(c.tep_dinh_kem_url) : null;
              return (
                <div
                  key={c.ma_binh_luan}
                  className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                >
                  <div className="text-[11px] text-slate-500 mb-1 px-1">
                    <span className="font-semibold text-[#0C2B64]">{c.nguoi_dung.ho_ten}</span> •{' '}
                    {c.ngay_tao.slice(11, 16)} {c.ngay_tao.slice(0, 10)}
                  </div>
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm shadow-sm space-y-2 ${
                      isMe
                        ? 'bg-[#0B3B8C] text-white rounded-br-sm'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'
                    }`}
                  >
                    {fileHref && c.loai_tep === 'IMAGE' && (
                      <a href={fileHref} target="_blank" rel="noreferrer" className="block">
                        <img
                          src={fileHref}
                          alt={c.ten_tep || 'Ảnh đính kèm'}
                          className="max-h-56 rounded-xl object-cover border border-black/10"
                        />
                      </a>
                    )}

                    {fileHref && c.loai_tep === 'AUDIO' && (
                      <div className="space-y-1">
                        <audio controls src={fileHref} className="w-60 max-w-full h-9" />
                        {c.ten_tep && (
                          <div className={`text-[10px] ${isMe ? 'text-blue-200' : 'text-slate-400'}`}>
                            {c.ten_tep}
                          </div>
                        )}
                      </div>
                    )}

                    {fileHref && c.loai_tep === 'FILE' && (
                      <a
                        href={fileHref}
                        target="_blank"
                        rel="noreferrer"
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                          isMe
                            ? 'bg-white/10 border-white/20 text-white hover:bg-white/20'
                            : 'bg-slate-50 border-slate-200 text-[#0C2B64] hover:bg-blue-50'
                        }`}
                      >
                        <FileText className="w-4 h-4 shrink-0" />
                        <span className="truncate max-w-[200px]">{c.ten_tep || 'Tệp đính kèm'}</span>
                        <Download className="w-3.5 h-3.5 shrink-0 ml-auto" />
                      </a>
                    )}

                    {c.noi_dung && <div className="whitespace-pre-wrap break-words">{c.noi_dung}</div>}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {/* Pending attachment preview */}
        {attachment && (
          <div className="px-4 py-2 bg-blue-50 border-t border-blue-100 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 min-w-0 text-[#0C2B64] font-semibold">
              {attachment.fileType === 'IMAGE' ? (
                <ImageIcon className="w-4 h-4 text-[#1D7AFC] shrink-0" />
              ) : attachment.fileType === 'AUDIO' ? (
                <Mic className="w-4 h-4 text-[#EA580C] shrink-0" />
              ) : (
                <FileText className="w-4 h-4 text-[#0B3B8C] shrink-0" />
              )}
              <span className="truncate">{attachment.fileName}</span>
            </div>
            <button
              type="button"
              onClick={() => setAttachment(null)}
              className="p-1 rounded-md hover:bg-blue-100 text-slate-600"
              title="Gỡ tệp"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => void handleSend(e)}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.zip,.csv,.txt"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />

          <button
            type="button"
            disabled={uploading || recording}
            onClick={() => fileInputRef.current?.click()}
            title="Đính kèm ảnh, tài liệu (PDF/Word/Excel) hoặc âm thanh"
            className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-[#0B3B8C] disabled:opacity-50 transition-colors shrink-0"
          >
            <Paperclip className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={uploading}
            onClick={() => void toggleRecording()}
            title={recording ? 'Dừng ghi âm' : 'Ghi âm giọng nói'}
            className={`p-2.5 rounded-xl border transition-colors shrink-0 inline-flex items-center gap-1 text-xs font-bold ${
              recording
                ? 'bg-red-600 border-red-600 text-white animate-pulse'
                : 'border-slate-200 text-slate-600 hover:bg-orange-50 hover:text-[#EA580C]'
            }`}
          >
            {recording ? (
              <>
                <Square className="w-3.5 h-3.5" />
                <span>{recordSeconds}s</span>
              </>
            ) : (
              <Mic className="w-4 h-4" />
            )}
          </button>

          <input
            value={noiDung}
            onChange={(e) => setNoiDung(e.target.value)}
            onPaste={(e) => void handlePaste(e)}
            placeholder={
              uploading
                ? 'Đang tải tệp lên...'
                : 'Nhập tin nhắn hoặc dán ảnh (Ctrl+V)...'
            }
            className="flex-1 min-w-0 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#0B3B8C] focus:outline-none"
          />

          <button
            type="submit"
            disabled={sending || uploading || (!noiDung.trim() && !attachment)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#EA580C] hover:to-[#C2410C] text-white text-sm font-bold disabled:opacity-50 shrink-0 shadow-sm"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Gửi</span>
          </button>
        </form>
      </div>
    </div>
  );
}
