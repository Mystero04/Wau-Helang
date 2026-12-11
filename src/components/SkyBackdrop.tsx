export function SkyBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 bg-gradient-to-b from-[#38BDF8] via-[#7DD3FC] to-[#E0F2FE]"
    >
      {/* Warm sunlit glow at top right */}
      <div className="absolute -top-24 -right-20 h-96 w-96 rounded-full bg-[#FEF08A]/35 blur-3xl" />

      {/* Soft drifting clouds */}
      <svg
        viewBox="0 0 320 120"
        className="sky-cloud-slow absolute top-10 left-[4%] w-64 sm:w-80 opacity-85"
      >
        <g fill="#FFFFFF">
          <circle cx="80" cy="70" r="34" />
          <circle cx="122" cy="54" r="42" />
          <circle cx="172" cy="64" r="36" />
          <circle cx="212" cy="74" r="28" />
          <rect x="75" y="70" width="140" height="34" rx="17" />
        </g>
      </svg>

      <svg
        viewBox="0 0 320 120"
        className="sky-cloud-med absolute top-28 right-[6%] w-56 sm:w-72 opacity-75"
      >
        <g fill="#FFFFFF">
          <circle cx="90" cy="72" r="30" />
          <circle cx="135" cy="56" r="38" />
          <circle cx="182" cy="66" r="32" />
          <rect x="85" y="70" width="110" height="30" rx="15" />
        </g>
      </svg>

      <svg
        viewBox="0 0 320 120"
        className="sky-cloud-slow absolute bottom-12 left-[14%] w-60 opacity-65"
      >
        <g fill="#FFFFFF">
          <circle cx="95" cy="72" r="28" />
          <circle cx="140" cy="58" r="34" />
          <circle cx="184" cy="68" r="26" />
          <rect x="90" y="70" width="102" height="28" rx="14" />
        </g>
      </svg>

      {/* Decorative small Malaysian kites gliding in the background */}
      <svg
        viewBox="0 0 100 100"
        className="bg-kite-float absolute top-24 right-[18%] w-16 h-16 opacity-60"
      >
        <path
          d="M50 18 C32 10, 14 20, 8 36 C24 44, 38 44, 50 52 C62 44, 76 44, 92 36 C86 20, 68 10, 50 18 Z"
          fill="#C81E1E"
          stroke="#F59E0B"
          strokeWidth="2.5"
        />
        <path
          d="M44 52 L34 76 C44 70, 56 70, 66 76 L56 52 Z"
          fill="#F59E0B"
        />
        <path
          d="M50 48 Q44 74 52 96"
          fill="none"
          stroke="#FFFDF5"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
      </svg>

      <svg
        viewBox="0 0 100 100"
        className="bg-kite-float absolute bottom-24 right-[8%] w-14 h-14 opacity-55"
        style={{ animationDelay: '2.1s' }}
      >
        <path
          d="M50 18 C32 10, 14 20, 8 36 C24 44, 38 44, 50 52 C62 44, 76 44, 92 36 C86 20, 68 10, 50 18 Z"
          fill="#0F5E72"
          stroke="#FEF08A"
          strokeWidth="2.5"
        />
        <path
          d="M44 52 L34 76 C44 70, 56 70, 66 76 L56 52 Z"
          fill="#F59E0B"
        />
        <path
          d="M50 48 Q56 74 48 96"
          fill="none"
          stroke="#FFFDF5"
          strokeWidth="1.5"
          strokeDasharray="3 2"
        />
      </svg>

      <svg
        viewBox="0 0 100 100"
        className="bg-kite-float hidden sm:block absolute top-64 left-[3%] w-12 h-12 opacity-50"
        style={{ animationDelay: '1.2s' }}
      >
        <path
          d="M50 18 C32 10, 14 20, 8 36 C24 44, 38 44, 50 52 C62 44, 76 44, 92 36 C86 20, 68 10, 50 18 Z"
          fill="#D97706"
          stroke="#FFFDF5"
          strokeWidth="2.5"
        />
        <path
          d="M44 52 L34 76 C44 70, 56 70, 66 76 L56 52 Z"
          fill="#C81E1E"
        />
      </svg>
    </div>
  );
}
