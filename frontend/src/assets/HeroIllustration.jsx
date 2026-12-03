export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg rounded-3xl border border-emerald-200/80 bg-white p-6 shadow-xl shadow-emerald-950/5">
      <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full bg-emerald-500" />
          <span className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
            Circular Recovery Telemetry
          </span>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
          CPCB Compliant
        </span>
      </div>

      <svg
        viewBox="0 0 420 260"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full"
        aria-label="Smart E-Waste Circular Recycling Diagram"
      >
        <rect x="12" y="16" width="396" height="228" rx="18" fill="#F0FDF4" />
        <circle cx="210" cy="130" r="84" stroke="#86EFAC" strokeWidth="2" strokeDasharray="6 6" />
        <circle cx="210" cy="130" r="56" fill="#FFFFFF" stroke="#16A34A" strokeWidth="2.5" />

        {/* Central Recycle Emblem */}
        <path
          d="M210 96L224 120H196L210 96Z"
          fill="#16A34A"
        />
        <path
          d="M180 144L194 120L208 144H180Z"
          fill="#15803D"
        />
        <path
          d="M212 144L226 120L240 144H212Z"
          fill="#14532D"
        />
        <text x="210" y="166" textAnchor="middle" fill="#064E3B" fontSize="11" fontWeight="700">
          ZERO LANDFILL
        </text>

        {/* Left Node: Devices */}
        <rect x="28" y="42" width="96" height="58" rx="12" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
        <rect x="44" y="54" width="32" height="22" rx="3" fill="#064E3B" />
        <rect x="48" y="58" width="24" height="14" rx="1.5" fill="#4ADE80" />
        <rect x="86" y="54" width="18" height="28" rx="3" fill="#16A34A" />
        <text x="76" y="92" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="600">
          1. Book Pickup
        </text>

        {/* Right Node: Verified Facility */}
        <rect x="296" y="42" width="96" height="58" rx="12" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
        <path d="M322 76V56L344 48L366 56V76H322Z" fill="#DCFCE7" stroke="#16A34A" strokeWidth="1.5" />
        <rect x="339" y="63" width="10" height="13" fill="#16A34A" />
        <text x="344" y="92" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="600">
          2. Verified Plant
        </text>

        {/* Bottom Left: Safe Recovery */}
        <rect x="28" y="162" width="96" height="58" rx="12" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
        <circle cx="76" cy="184" r="13" fill="#DCFCE7" />
        <path d="M70 184L74 188L83 179" stroke="#16A34A" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <text x="76" y="210" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="600">
          3. Certified Track
        </text>

        {/* Bottom Right: EcoPoints */}
        <rect x="296" y="162" width="96" height="58" rx="12" fill="#FFFFFF" stroke="#BBF7D0" strokeWidth="1.5" />
        <circle cx="344" cy="184" r="13" fill="#064E3B" />
        <text x="344" y="188" textAnchor="middle" fill="#4ADE80" fontSize="11" fontWeight="800">
          ★
        </text>
        <text x="344" y="210" textAnchor="middle" fill="#0F172A" fontSize="10" fontWeight="600">
          4. Earn EcoPoints
        </text>
      </svg>

      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-emerald-50/70 p-2.5">
          <p className="text-xs text-slate-500">Traceability</p>
          <p className="text-sm font-bold text-emerald-950">7-Stage Live</p>
        </div>
        <div className="rounded-xl bg-emerald-50/70 p-2.5">
          <p className="text-xs text-slate-500">Centres</p>
          <p className="text-sm font-bold text-emerald-950">100% Verified</p>
        </div>
        <div className="rounded-xl bg-emerald-50/70 p-2.5">
          <p className="text-xs text-slate-500">Rewards</p>
          <p className="text-sm font-bold text-emerald-950">Verified Points</p>
        </div>
      </div>
    </div>
  );
}
