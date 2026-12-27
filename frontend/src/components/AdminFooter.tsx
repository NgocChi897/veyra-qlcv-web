import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Headphones,
  HelpCircle,
  Home,
  LayoutGrid,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function FacebookIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.7v3h2.5V21h3.3z" />
    </svg>
  );
}

function LinkedInIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.9 8.5a1.9 1.9 0 1 1 0-3.8 1.9 1.9 0 0 1 0 3.8zM5.2 19.5V10h3.3v9.5H5.2zm5.5 0V10h3.2v1.3h.1c.4-.8 1.5-1.6 3.1-1.6 3.3 0 3.9 2.2 3.9 5v4.8h-3.3v-4.2c0-1 0-2.3-1.4-2.3s-1.6 1.1-1.6 2.2v4.3h-3.3z" />
    </svg>
  );
}

function YouTubeIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15.1V8.9l5.2 3.1-5.2 3.1z" />
    </svg>
  );
}

function QrSampleSvg() {
  return (
    <svg viewBox="0 0 40 40" className="w-11 h-11 text-[#0C2B64]" aria-hidden="true">
      <rect x="2" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="5.5" y="5.5" width="5" height="5" fill="currentColor" />
      <rect x="26" y="2" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="29.5" y="5.5" width="5" height="5" fill="currentColor" />
      <rect x="2" y="26" width="12" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <rect x="5.5" y="29.5" width="5" height="5" fill="currentColor" />
      <rect x="17" y="4" width="3" height="3" fill="currentColor" />
      <rect x="21" y="8" width="3" height="3" fill="currentColor" />
      <rect x="17" y="13" width="4" height="4" fill="currentColor" />
      <rect x="4" y="17" width="4" height="4" fill="currentColor" />
      <rect x="10" y="18" width="4" height="3" fill="currentColor" />
      <rect x="18" y="20" width="5" height="5" fill="currentColor" />
      <rect x="26" y="18" width="4" height="4" fill="currentColor" />
      <rect x="33" y="19" width="4" height="4" fill="currentColor" />
      <rect x="17" y="28" width="3" height="4" fill="currentColor" />
      <rect x="23" y="27" width="5" height="3" fill="currentColor" />
      <rect x="31" y="27" width="6" height="4" fill="currentColor" />
      <rect x="21" y="33" width="4" height="4" fill="currentColor" />
      <rect x="28" y="34" width="4" height="3" fill="currentColor" />
      <rect x="34" y="33" width="3" height="4" fill="currentColor" />
    </svg>
  );
}

const ADMIN_QUICK_LINKS = [
  { label: 'Trang chủ', to: '/', icon: Home },
  { label: 'Gửi yêu cầu', to: '/requests', icon: Send },
  { label: 'Tra cứu yêu cầu', to: '/portal?tab=portal', icon: Search },
  { label: 'Hướng dẫn sử dụng', to: '/portal?tab=guide', icon: BookOpen },
  { label: 'Hỗ trợ & FAQ', to: '/portal?tab=support', icon: HelpCircle }
];

const COMMITMENTS = [
  'Minh bạch tiến độ',
  'Bảo mật thông tin',
  'Đúng thời hạn SLA',
  'Lưu trữ lịch sử yêu cầu'
];

export function AdminFooter() {
  const navigate = useNavigate();

  return (
    <footer className="mt-auto">
      {/* 1. Top Support Strip */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#0B4AD1] via-[#1366F0] to-[#0A3FA6] text-white border-t border-white/15">
        <div className="pointer-events-none absolute -left-10 -bottom-10 w-44 h-44 rounded-full bg-sky-300/15" />
        <div className="pointer-events-none absolute right-0 top-0 w-72 h-full bg-gradient-to-l from-white/10 to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 lg:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          {/* Left: Headset + Support text */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white/15 border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
              <Headphones className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
            </div>
            <div className="hidden sm:block h-10 w-px bg-white/20 shrink-0" />
            <div>
              <h3 className="text-base sm:text-xl font-extrabold tracking-tight">
                Bạn cần <span className="text-[#FDBA74]">hỗ trợ?</span>
              </h3>
              <p className="text-xs sm:text-sm text-blue-100">
                Đội ngũ VEYRA luôn sẵn sàng đồng hành cùng bạn!
              </p>
            </div>
          </div>

          {/* Middle: Hotline, Email, Hours */}
          <div className="flex flex-wrap items-center gap-4 xl:gap-6">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
                <Phone className="w-4 h-4 text-white" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold text-white">1900 1234</div>
                <div className="text-[11px] text-blue-100/80">Hotline hỗ trợ</div>
              </div>
            </div>

            <div className="hidden xl:block h-9 w-px bg-white/20" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4 text-white" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold text-white">support@veyra.vn</div>
                <div className="text-[11px] text-blue-100/80">Email hỗ trợ</div>
              </div>
            </div>

            <div className="hidden xl:block h-9 w-px bg-white/20" />

            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-white/25 flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-white" />
              </div>
              <div className="leading-tight">
                <div className="text-sm font-extrabold text-white">8:00 – 17:30</div>
                <div className="text-[11px] text-blue-100/80">Thứ 2 – Thứ 6</div>
              </div>
            </div>
          </div>

          {/* Right: CTA Button */}
          <button
            type="button"
            onClick={() => navigate('/requests')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#F97316] hover:to-[#C2410C] text-white text-sm font-bold shadow-[0_8px_20px_-4px_rgba(249,115,22,0.65)] transition-all shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>Gửi yêu cầu ngay</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 2. Main 4-Column Dark Navy Footer */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#0A275C] via-[#071D48] to-[#041230] text-slate-200 py-9">
        {/* Subtle bottom-right skyline accent */}
        <svg
          viewBox="0 0 360 120"
          className="pointer-events-none absolute bottom-0 right-0 w-80 h-28 opacity-20 hidden md:block"
          aria-hidden="true"
        >
          <path
            d="M360,120 L360,90 L336,90 L336,52 L314,52 L314,80 L296,80 L296,30 L270,30 L270,74 L248,74 L248,18 L222,18 L222,68 L198,68 L198,44 L170,44 L170,84 L138,84 L138,62 L106,62 L106,96 L0,96 L0,120 Z"
            fill="#60A5FA"
          />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 lg:px-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-[1.35fr_0.95fr_1.15fr_0.95fr] gap-8">
          {/* Column 1: Brand + Social + QR */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src="/veyra-logo.jpg"
                alt="VEYRA"
                className="w-12 h-12 rounded-full object-cover bg-white ring-2 ring-white/25 shrink-0"
              />
              <div>
                <div className="text-2xl font-extrabold tracking-tight text-white leading-none">
                  VEYRA
                </div>
                <div className="text-xs font-medium text-sky-200/85 mt-1">
                  Smart Work Management
                </div>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Nền tảng quản lý công việc thông minh, hiệu quả, giúp tối ưu quy trình làm việc và
              nâng cao năng suất.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  aria-label="VEYRA Facebook"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
                >
                  <FacebookIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  aria-label="VEYRA LinkedIn"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
                >
                  <LinkedInIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/portal?tab=guide')}
                  aria-label="VEYRA YouTube"
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
                >
                  <YouTubeIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="h-10 w-px bg-white/20" />

              <div className="flex items-center gap-2.5">
                <div className="bg-white p-1.5 rounded-lg shadow-sm shrink-0">
                  <QrSampleSvg />
                </div>
                <span className="text-[11px] leading-snug text-slate-200 font-medium max-w-[90px]">
                  Quét QR trải nghiệm VEYRA
                </span>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-white uppercase mb-4">
              <LayoutGrid className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span>LIÊN KẾT NHANH</span>
            </h4>
            <ul className="space-y-1.5">
              {ADMIN_QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => navigate(item.to)}
                      className="w-full flex items-center justify-between py-1.5 text-sm text-slate-200 hover:text-white group transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5">
                        <Icon className="w-4 h-4 text-sky-300/80 group-hover:text-[#FB923C] transition-colors shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Column 3: Contact Info */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-white uppercase mb-4">
              <Phone className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span>THÔNG TIN LIÊN HỆ</span>
            </h4>
            <ul className="space-y-3 text-sm text-slate-200">
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-sky-300 shrink-0" />
                <span>
                  Hotline:{' '}
                  <strong className="text-[#FB923C] font-extrabold text-base">1900 1234</strong>
                </span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="w-4 h-4 text-sky-300 shrink-0" />
                <span>Email: support@veyra.vn</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div>Thứ 2 – Thứ 6</div>
                  <div className="text-slate-300">8:00 – 17:30</div>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <span>Trụ sở: Số 123, Đường Hùng Vương, Phường 5, TP. Cà Mau, Tỉnh Cà Mau</span>
              </li>
            </ul>
          </div>

          {/* Column 4: Service Commitments */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-white uppercase mb-4">
              <ShieldCheck className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span>CAM KẾT DỊCH VỤ</span>
            </h4>
            <ul className="space-y-3 text-sm text-slate-200">
              {COMMITMENTS.map((text) => (
                <li key={text} className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* 3. Bottom Copyright Bar */}
      <div className="bg-[#04102B] border-t border-white/10 text-slate-300">
        <div className="max-w-7xl mx-auto px-4 lg:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
            <span>© 2026 VEYRA. All rights reserved.</span>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => navigate('/portal?tab=guide')}
              className="hover:text-white transition-colors"
            >
              Điều khoản sử dụng
            </button>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => navigate('/portal?tab=support')}
              className="hover:text-white transition-colors"
            >
              Chính sách bảo mật
            </button>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => navigate('/portal?tab=support')}
              className="hover:text-white transition-colors"
            >
              Quy định về dữ liệu cá nhân
            </button>
          </div>

          <div className="flex items-center gap-2.5">
            <span>Kết nối với chúng tôi:</span>
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="Facebook VEYRA"
              className="w-7 h-7 rounded-full bg-white text-[#0A275C] hover:bg-sky-100 flex items-center justify-center transition-colors"
            >
              <FacebookIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              aria-label="LinkedIn VEYRA"
              className="w-7 h-7 rounded-full bg-white text-[#0A275C] hover:bg-sky-100 flex items-center justify-center transition-colors"
            >
              <LinkedInIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/portal?tab=guide')}
              aria-label="YouTube VEYRA"
              className="w-7 h-7 rounded-full bg-white text-[#0A275C] hover:bg-sky-100 flex items-center justify-center transition-colors"
            >
              <YouTubeIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
