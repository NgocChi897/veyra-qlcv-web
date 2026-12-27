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

export type FooterSectionTarget = 'home' | 'portal' | 'guide' | 'support';

interface GuestFooterProps {
  onNavigate: (section: FooterSectionTarget) => void;
}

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

function LaptopBannerIllustration() {
  return (
    <svg viewBox="0 0 160 110" className="w-36 h-24 shrink-0 hidden sm:block" aria-hidden="true">
      <ellipse cx="74" cy="96" rx="52" ry="7" fill="#062056" opacity="0.45" />
      <rect x="24" y="16" width="78" height="54" rx="7" fill="#0B2E6B" stroke="#93C5FD" strokeWidth="2.5" />
      <rect x="30" y="22" width="66" height="42" rx="4" fill="#EFF6FF" />
      <rect x="36" y="28" width="30" height="4" rx="2" fill="#93C5FD" />
      <rect x="36" y="36" width="44" height="3" rx="1.5" fill="#BFDBFE" />
      <circle cx="63" cy="50" r="10" fill="#1D7AFC" />
      <path d="M58.5 50.2l3 3 5.5-5.8" fill="none" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points="18,72 108,72 122,87 32,87" fill="#DBEAFE" stroke="#60A5FA" strokeWidth="1.5" />
      <rect x="64" y="80" width="22" height="3.5" rx="1.5" fill="#60A5FA" />
      <rect x="112" y="12" width="24" height="24" rx="6" fill="#FFFFFF" opacity="0.95" />
      <rect x="117" y="17" width="14" height="3" rx="1.5" fill="#2563EB" />
      <rect x="117" y="23" width="6" height="6" rx="1" fill="#93C5FD" />
      <rect x="125" y="23" width="6" height="6" rx="1" fill="#60A5FA" />
      <rect x="122" y="46" width="22" height="22" rx="6" fill="#FFFFFF" opacity="0.92" />
      <path d="M133 51a4 4 0 0 0-4 4v3l-1.5 2h11l-1.5-2v-3a4 4 0 0 0-4-4z" fill="#1D7AFC" />
    </svg>
  );
}

const QUICK_LINKS: Array<{
  label: string;
  target: FooterSectionTarget;
  icon: typeof Home;
}> = [
  { label: 'Trang chủ', target: 'home', icon: Home },
  { label: 'Gửi yêu cầu', target: 'portal', icon: Send },
  { label: 'Tra cứu yêu cầu', target: 'portal', icon: Search },
  { label: 'Hướng dẫn sử dụng', target: 'guide', icon: BookOpen },
  { label: 'Hỗ trợ & FAQ', target: 'support', icon: HelpCircle }
];

const COMMITMENTS = [
  'Minh bạch tiến độ',
  'Bảo mật thông tin',
  'Đúng thời hạn SLA',
  'Lưu trữ lịch sử yêu cầu'
];

export function GuestFooter({ onNavigate }: GuestFooterProps) {
  return (
    <footer className="relative mt-auto">
      {/* 1. Floating CTA Banner Strip (half over light background, half over dark navy footer) */}
      <div className="relative pt-4">
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[#0A275C]" />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#0B4AD1] via-[#1366F0] to-[#0A3FA6] text-white px-5 py-5 sm:px-8 sm:py-6 shadow-[0_16px_38px_-12px_rgba(10,45,120,0.5)] border border-white/20">
            <div className="pointer-events-none absolute -right-12 -bottom-12 w-56 h-56 rounded-full bg-white/10" />
            <div className="pointer-events-none absolute right-24 top-0 w-32 h-32 rounded-full bg-sky-300/10" />

            <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-5">
              {/* Left illustration + Title */}
              <div className="flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left">
                <LaptopBannerIllustration />
                <div className="hidden lg:block h-16 w-px bg-white/20 shrink-0" />
                <div className="flex flex-col sm:flex-row items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-white/15 border border-white/30 flex items-center justify-center shrink-0">
                    <Headphones className="w-6 h-6 text-white" />
                  </div>
                  <div className="space-y-1.5">
                    <h3 className="text-lg sm:text-xl font-extrabold tracking-tight uppercase">
                      ĐỒNG HÀNH CÙNG <span className="text-[#FDBA74]">VEYRA</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-blue-100">
                      Giải pháp quản lý công việc thông minh, tối ưu hiệu quả vận hành.
                    </p>
                    <div className="inline-flex flex-wrap items-center justify-center sm:justify-start gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/25 text-[11px] sm:text-xs font-medium text-white">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                      <span>Hỗ trợ tận tâm • An toàn bảo mật • Hiệu quả bền vững</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right CTA */}
              <div className="flex flex-col items-center lg:items-end gap-2 lg:pl-6 lg:border-l lg:border-white/20 shrink-0 w-full lg:w-auto">
                <span className="text-xs sm:text-sm font-semibold text-blue-50">
                  Sẵn sàng trải nghiệm dịch vụ?
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('portal')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-gradient-to-r from-[#FB923C] to-[#EA580C] hover:from-[#F97316] hover:to-[#C2410C] text-white text-sm font-bold shadow-[0_8px_20px_-4px_rgba(249,115,22,0.65)] transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>Gửi yêu cầu ngay</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Main 4-Column Dark Navy Footer */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#0A275C] via-[#071D48] to-[#041230] text-slate-200 pt-10 pb-8">
        {/* Subtle decorative skyline left + dotted globe right */}
        <svg
          viewBox="0 0 360 110"
          className="pointer-events-none absolute bottom-0 left-0 w-80 h-24 opacity-15 hidden md:block"
          aria-hidden="true"
        >
          <path
            d="M0,110 L0,85 L22,85 L22,55 L42,55 L42,78 L58,78 L58,36 L82,36 L82,70 L102,70 L102,22 L126,22 L126,64 L148,64 L148,44 L175,44 L175,80 L205,80 L205,58 L230,58 L230,90 L360,90 L360,110 Z"
            fill="#60A5FA"
          />
        </svg>
        <svg
          viewBox="0 0 320 140"
          className="pointer-events-none absolute bottom-0 right-0 w-80 h-32 opacity-20 hidden md:block"
          aria-hidden="true"
        >
          <ellipse cx="220" cy="145" rx="140" ry="85" fill="none" stroke="#60A5FA" strokeWidth="1.2" strokeDasharray="3 4" />
          <ellipse cx="220" cy="145" rx="100" ry="85" fill="none" stroke="#93C5FD" strokeWidth="1" strokeDasharray="2 4" />
          <ellipse cx="220" cy="145" rx="58" ry="85" fill="none" stroke="#60A5FA" strokeWidth="1" />
          <line x1="80" y1="115" x2="320" y2="115" stroke="#60A5FA" strokeWidth="0.9" strokeDasharray="3 3" />
          <line x1="100" y1="90" x2="320" y2="90" stroke="#93C5FD" strokeWidth="0.9" strokeDasharray="3 3" />
          <circle cx="152" cy="90" r="3" fill="#93C5FD" />
          <circle cx="238" cy="74" r="3.5" fill="#FDBA74" />
          <circle cx="282" cy="108" r="3" fill="#60A5FA" />
        </svg>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.35fr_0.95fr_1.15fr_0.95fr] gap-8 lg:gap-10">
          {/* Column 1: Brand Info */}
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
            <div className="w-14 h-0.5 bg-[#FB923C] rounded-full" />
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Nền tảng tiếp nhận và quản lý yêu cầu công việc tập trung, minh bạch và hiệu quả,
              đồng hành cùng cơ quan, doanh nghiệp trên hành trình chuyển đổi số.
            </p>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="VEYRA Facebook"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <FacebookIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="VEYRA LinkedIn"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <LinkedInIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('guide')}
                aria-label="VEYRA YouTube"
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-colors"
              >
                <YouTubeIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div>
            <h4 className="flex items-center gap-2 text-sm font-extrabold tracking-wide text-white uppercase mb-4">
              <LayoutGrid className="w-4 h-4 text-[#FB923C] shrink-0" />
              <span>LIÊN KẾT NHANH</span>
            </h4>
            <ul className="space-y-1.5">
              {QUICK_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.target)}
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
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 sm:gap-3">
            <span>© 2026 VEYRA. All rights reserved.</span>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
              className="hover:text-white transition-colors"
            >
              Điều khoản sử dụng
            </button>
            <span className="text-white/25">|</span>
            <button
              type="button"
              onClick={() => onNavigate('support')}
              className="hover:text-white transition-colors"
            >
              Chính sách bảo mật
            </button>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="text-slate-300">Kết nối với chúng tôi:</span>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="Facebook VEYRA"
              className="w-7 h-7 rounded-full bg-white text-[#0A275C] hover:bg-sky-100 flex items-center justify-center transition-colors"
            >
              <FacebookIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              aria-label="LinkedIn VEYRA"
              className="w-7 h-7 rounded-full bg-white text-[#0A275C] hover:bg-sky-100 flex items-center justify-center transition-colors"
            >
              <LinkedInIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('guide')}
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
