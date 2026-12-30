import { useState } from 'react';

interface BrandEmblemProps {
  sizeClass?: string;
}

export function BrandEmblem({ sizeClass = 'w-10 h-10' }: BrandEmblemProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`${sizeClass} shrink-0 rounded-xl bg-[#0A131F] border border-cyan-400/70 p-1 flex items-center justify-center`}
        aria-label="ANTHI Thor"
      >
        <svg className="w-full h-full" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path
            d="M60 8L102 22V56C102 82 84 101 60 112C36 101 18 82 18 56V22L60 8Z"
            fill="#0F172A"
            stroke="#38BDF8"
            strokeWidth="3"
          />
          <rect x="42" y="34" width="36" height="22" rx="4" fill="#CBD5E1" stroke="#F59E0B" strokeWidth="2" />
          <rect x="55" y="56" width="10" height="30" rx="2" fill="#92400E" stroke="#F59E0B" strokeWidth="1.5" />
          <path
            d="M42 44L26 52L36 60L28 74M78 44L94 52L84 60L92 74"
            stroke="#38BDF8"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    );
  }

  return (
    <img
      src="./logo.png"
      alt="ANTHI Thor"
      className={`${sizeClass} shrink-0 rounded-xl bg-[#0A131F] object-contain p-0.5 shadow-sm`}
      style={{ objectFit: 'contain' }}
      onError={() => setFailed(true)}
    />
  );
}
