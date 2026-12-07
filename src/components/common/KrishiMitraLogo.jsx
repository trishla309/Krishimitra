'use client';

/**
 * Reusable transparent SVG brand logo for KrishiMitra.
 * Handshake + 3 golden wheat stalks inside a rounded forest-green badge.
 */
export function KrishiMitraEmblem({ size = 40, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {/* Rounded Forest-Green Badge with Fresh-Green Border (Transparent Outer Background) */}
      <rect
        x="4"
        y="4"
        width="112"
        height="112"
        rx="24"
        fill="#14532d"
        stroke="#38a148"
        strokeWidth="5.5"
      />

      {/* ================= THREE GOLDEN WHEAT STALKS ================= */}
      {/* Center Wheat Stalk */}
      <g fill="#f5b81d" stroke="#f5b81d" strokeLinecap="round" strokeLinejoin="round">
        {/* Top awn & stem */}
        <line x1="60" y1="10" x2="60" y2="54" strokeWidth="2.2" />
        {/* Side awns */}
        <line x1="53" y1="17" x2="53" y2="27" strokeWidth="1.6" />
        <line x1="67" y1="17" x2="67" y2="27" strokeWidth="1.6" />
        {/* Terminal grain */}
        <path d="M60 15 C63.2 19, 63.2 24.5, 60 27.5 C56.8 24.5, 56.8 19, 60 15 Z" stroke="none" />
        {/* Pair 1 */}
        <path d="M59 31 C53.5 29.5, 50.5 25.5, 52.5 21.5 C56.5 23.5, 59 27.5, 59 31 Z" stroke="none" />
        <path d="M61 31 C66.5 29.5, 69.5 25.5, 67.5 21.5 C63.5 23.5, 61 27.5, 61 31 Z" stroke="none" />
        {/* Pair 2 */}
        <path d="M59 39.5 C53.5 38, 50.5 34, 52.5 30 C56.5 32, 59 36, 59 39.5 Z" stroke="none" />
        <path d="M61 39.5 C66.5 38, 69.5 34, 67.5 30 C63.5 32, 61 36, 61 39.5 Z" stroke="none" />
        {/* Pair 3 */}
        <path d="M59 48 C53.5 46.5, 50.5 42.5, 52.5 38.5 C56.5 40.5, 59 44.5, 59 48 Z" stroke="none" />
        <path d="M61 48 C66.5 46.5, 69.5 42.5, 67.5 38.5 C63.5 40.5, 61 44.5, 61 48 Z" stroke="none" />
      </g>

      {/* Left Wheat Stalk (tilted -26 deg) */}
      <g
        transform="translate(-16, 7) rotate(-26 60 44)"
        fill="#f5b81d"
        stroke="#f5b81d"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="60" y1="14" x2="60" y2="54" strokeWidth="2" />
        <line x1="54" y1="20" x2="54" y2="28" strokeWidth="1.4" />
        <line x1="66" y1="20" x2="66" y2="28" strokeWidth="1.4" />
        <path d="M60 18 C62.8 21.5, 62.8 26, 60 28.5 C57.2 26, 57.2 21.5, 60 18 Z" stroke="none" />
        <path d="M59 32 C54.2 30.8, 51.6 27.4, 53.3 23.8 C56.8 25.6, 59 29, 59 32 Z" stroke="none" />
        <path d="M61 32 C65.8 30.8, 68.4 27.4, 66.7 23.8 C63.2 25.6, 61 29, 61 32 Z" stroke="none" />
        <path d="M59 39.5 C54.2 38.3, 51.6 34.9, 53.3 31.3 C56.8 33.1, 59 36.5, 59 39.5 Z" stroke="none" />
        <path d="M61 39.5 C65.8 38.3, 68.4 34.9, 66.7 31.3 C63.2 33.1, 61 36.5, 61 39.5 Z" stroke="none" />
        <path d="M59 47 C54.2 45.8, 51.6 42.4, 53.3 38.8 C56.8 40.6, 59 44, 59 47 Z" stroke="none" />
        <path d="M61 47 C65.8 45.8, 68.4 42.4, 66.7 38.8 C63.2 40.6, 61 44, 61 47 Z" stroke="none" />
      </g>

      {/* Right Wheat Stalk (tilted +26 deg) */}
      <g
        transform="translate(16, 7) rotate(26 60 44)"
        fill="#f5b81d"
        stroke="#f5b81d"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="60" y1="14" x2="60" y2="54" strokeWidth="2" />
        <line x1="54" y1="20" x2="54" y2="28" strokeWidth="1.4" />
        <line x1="66" y1="20" x2="66" y2="28" strokeWidth="1.4" />
        <path d="M60 18 C62.8 21.5, 62.8 26, 60 28.5 C57.2 26, 57.2 21.5, 60 18 Z" stroke="none" />
        <path d="M59 32 C54.2 30.8, 51.6 27.4, 53.3 23.8 C56.8 25.6, 59 29, 59 32 Z" stroke="none" />
        <path d="M61 32 C65.8 30.8, 68.4 27.4, 66.7 23.8 C63.2 25.6, 61 29, 61 32 Z" stroke="none" />
        <path d="M59 39.5 C54.2 38.3, 51.6 34.9, 53.3 31.3 C56.8 33.1, 59 36.5, 59 39.5 Z" stroke="none" />
        <path d="M61 39.5 C65.8 38.3, 68.4 34.9, 66.7 31.3 C63.2 33.1, 61 36.5, 61 39.5 Z" stroke="none" />
        <path d="M59 47 C54.2 45.8, 51.6 42.4, 53.3 38.8 C56.8 40.6, 59 44, 59 47 Z" stroke="none" />
        <path d="M61 47 C65.8 45.8, 68.4 42.4, 66.7 38.8 C63.2 40.6, 61 44, 61 47 Z" stroke="none" />
      </g>

      {/* ================= HARVEST-GOLD HANDSHAKE ================= */}
      {/* Left Cuff */}
      <rect
        x="21"
        y="55"
        width="10"
        height="26"
        rx="3.5"
        transform="rotate(24 26 68)"
        fill="#f5b81d"
      />

      {/* Right Cuff */}
      <rect
        x="89"
        y="55"
        width="10"
        height="26"
        rx="3.5"
        transform="rotate(-24 94 68)"
        fill="#f5b81d"
      />

      {/* Left Palm & Clasped Fingers */}
      <path
        d="M36 58 L54 60 L79 79 C81.5 81, 80.5 85, 77 85.5 L73 86 L73.5 88.5 C73.5 91.5, 69.5 93, 66.5 91.5 L64.5 90.5 L63 93 C61 95.5, 57 95, 55 92.5 L39 78 L30 75 Z"
        fill="#f5b81d"
      />

      {/* Right Hand & Top Thumb Clasping Over */}
      <path
        d="M84 58 L70 59 C65 55, 57 55, 52 59 L45 64 C42.5 66, 44.5 70, 48.5 69 L55 65 C58 63, 62 63, 66 66 L83 79 L90 75 Z"
        fill="#f5b81d"
        stroke="#14532d"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Finger Separation Lines on Right-Bottom */}
      <line x1="65" y1="77" x2="73" y2="85" stroke="#14532d" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="59" y1="81" x2="66" y2="89" stroke="#14532d" strokeWidth="2.4" strokeLinecap="round" />
      <line x1="53" y1="84" x2="59" y2="91" stroke="#14532d" strokeWidth="2.4" strokeLinecap="round" />

      {/* Four Rounded Knuckles Tucked on Bottom-Left */}
      <rect
        x="35"
        y="79"
        width="6.5"
        height="11"
        rx="3.2"
        transform="rotate(35 38 84)"
        fill="#f5b81d"
        stroke="#14532d"
        strokeWidth="1.8"
      />
      <rect
        x="41"
        y="83"
        width="6.5"
        height="11"
        rx="3.2"
        transform="rotate(35 44 88)"
        fill="#f5b81d"
        stroke="#14532d"
        strokeWidth="1.8"
      />
      <rect
        x="47"
        y="86"
        width="6.5"
        height="11"
        rx="3.2"
        transform="rotate(35 50 91)"
        fill="#f5b81d"
        stroke="#14532d"
        strokeWidth="1.8"
      />
      <rect
        x="53"
        y="89"
        width="6"
        height="9.5"
        rx="3"
        transform="rotate(35 56 93)"
        fill="#f5b81d"
        stroke="#14532d"
        strokeWidth="1.8"
      />
    </svg>
  );
}

const SIZE_MAP = {
  sm: { icon: 32, text: 'text-[20px]', gap: 'gap-2.5' },
  md: { icon: 40, text: 'text-[26px]', gap: 'gap-3' },
  lg: { icon: 48, text: 'text-[30px]', gap: 'gap-3.5' },
};

export default function KrishiMitraLogo({
  iconOnly = false,
  theme = 'light',
  size = 'md',
  subtitle = '',
  className = '',
}) {
  const cfg = typeof size === 'number'
    ? { icon: size, text: 'text-[26px]', gap: 'gap-3' }
    : SIZE_MAP[size] || SIZE_MAP.md;

  if (iconOnly) {
    return <KrishiMitraEmblem size={cfg.icon} className={`rounded-xl shadow-sm ${className}`} />;
  }

  const isDark = theme === 'dark';

  return (
    <span className={`inline-flex items-center ${cfg.gap} group ${className}`}>
      <KrishiMitraEmblem
        size={cfg.icon}
        className="rounded-xl shadow-sm group-hover:scale-105 transition-transform"
      />
      <span className="flex flex-col leading-none">
        <span
          style={{ fontFamily: 'var(--font-outfit), sans-serif' }}
          className={`${cfg.text} font-extrabold tracking-[-0.03em] leading-none ${
            isDark ? 'text-white' : 'text-[#112D1C]'
          }`}
        >
          Krishi
          <span className={isDark ? 'text-[#f5b81d]' : 'text-[#2E7D32]'}>Mitra</span>
        </span>
        {subtitle && (
          <span
            className={`text-[10px] uppercase tracking-wider font-semibold mt-0.5 ${
              isDark ? 'text-[#f5b81d]/90' : 'text-[#4F7D45]'
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
