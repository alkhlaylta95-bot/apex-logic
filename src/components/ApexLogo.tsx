import React from 'react';

interface ApexLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  showSubtitle?: boolean;
  subtitle?: string;
}

export const ApexLogo: React.FC<ApexLogoProps> = ({
  variant = 'dark',
  compact = false,
  showSubtitle = false,
  subtitle = 'Smart Registration Advisor',
}) => {
  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-3 shrink-0">
      <div
        className={`relative flex items-center justify-center rounded-xl shrink-0 ${
          compact ? 'w-9 h-9' : 'w-10 h-10'
        } bg-gradient-to-br from-[#5B3FD3] to-[#221A63] ring-1 ring-white/15`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          className={compact ? 'w-5 h-5' : 'w-6 h-6'}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Faceted geometric apex triangle representing intelligent routing */}
          <path
            d="M18 4L31 28H23.5L18 17.5L12.5 28H5L18 4Z"
            fill="white"
            fillOpacity="0.95"
          />
          <path
            d="M18 17.5L23.5 28H12.5L18 17.5Z"
            fill="#A78BFA"
            fillOpacity="0.88"
          />
          <circle cx="18" cy="24.2" r="2.1" fill="#0D152B" />
        </svg>
      </div>
      <div className="min-w-0 leading-tight">
        <div
          className={`font-display font-bold tracking-tight whitespace-nowrap ${
            compact ? 'text-[15px]' : 'text-[17px]'
          } ${isLight ? 'text-white' : 'text-[#0D152B]'}`}
        >
          APEX <span className={isLight ? 'text-[#C4B5FD]' : 'text-[#5B3FD3]'}>LOGIC</span>
        </div>
        {showSubtitle && (
          <div
            className={`text-[11px] font-medium truncate ${
              isLight ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
};
