import { BrandItem } from '../types/mall';

interface BrandLogoProps {
  brand: BrandItem;
}

export function BrandLogo({ brand }: BrandLogoProps) {
  if (brand.logoUrl) {
    return (
      <img
        src={brand.logoUrl}
        alt={brand.cnName}
        className="max-h-9 max-w-[92%] object-contain"
      />
    );
  }

  switch (brand.id) {
    case 'speedo':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[14px] font-black italic tracking-tight text-[#E12B38]">
            speedo
          </span>
          <svg viewBox="0 0 60 10" className="mt-0.5 h-2.5 w-11 text-[#E12B38]" aria-hidden="true">
            <path d="M2 7 C20 1, 40 1, 56 3 C38 4, 24 6, 8 9 Z" fill="currentColor" />
          </svg>
        </div>
      );
    case 'arena':
      return (
        <div className="flex items-center justify-center gap-1">
          <span className="text-[13px] font-extrabold tracking-tight text-neutral-900">arena</span>
          <svg viewBox="0 0 22 14" className="h-3 w-4 text-neutral-900" aria-hidden="true">
            <polygon points="5,2 10,7 5,12 0,7" fill="currentColor" />
            <polygon points="15,2 20,7 15,12 10,7" fill="currentColor" />
          </svg>
        </div>
      );
    case 'zoke':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[13px] font-black tracking-[0.14em] text-slate-900">ZOKE</span>
          <span className="mt-0.5 text-[10px] font-semibold tracking-[0.22em] text-slate-600">
            洲克
          </span>
        </div>
      );
    case 'lining':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <svg viewBox="0 0 46 16" className="h-3.5 w-10 text-[#DC2626]" aria-hidden="true">
            <path
              d="M4 13 C12 2, 24 1, 42 5 C28 5, 19 8, 12 14 Z"
              fill="currentColor"
            />
          </svg>
          <span className="text-[10px] font-black italic tracking-wider text-[#DC2626]">
            LI-NING
          </span>
        </div>
      );
    case 'anta':
      return (
        <div className="flex items-center justify-center gap-1">
          <span className="text-[12px] font-black italic tracking-wide text-slate-900">ANTA</span>
          <span className="inline-block h-2.5 w-2.5 rotate-45 bg-[#DC2626]" aria-hidden="true" />
        </div>
      );
    case 'swans':
      return (
        <span className="text-[13px] font-black italic tracking-wider text-[#E11D48]">SWANS</span>
      );
    case 'balneaire':
      return (
        <div className="flex items-baseline justify-center gap-0.5">
          <span className="font-serif text-[17px] font-semibold tracking-tighter text-neutral-900">
            BE
          </span>
          <span className="text-[10px] font-medium text-neutral-700">范德安</span>
        </div>
      );
    case 'yuelang':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <svg viewBox="0 0 36 16" className="h-4 w-9 text-[#140B8C]" aria-hidden="true">
            <path
              d="M2 12 C9 3, 18 3, 24 10 C28 14, 32 10, 35 6"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx="29" cy="4.5" r="2" fill="#E12B38" />
          </svg>
          <span className="mt-0.5 text-[9px] font-extrabold tracking-widest text-[#140B8C]">
            YUELANG
          </span>
        </div>
      );
    case 'joola':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <svg viewBox="0 0 24 14" className="h-3.5 w-6 text-[#A3D900]" aria-hidden="true">
            <polygon points="12,1 22,13 2,13" fill="currentColor" />
            <polygon points="12,5 17,12 7,12" fill="#FFFFFF" />
          </svg>
          <span className="text-[10px] font-black tracking-wider text-neutral-900">JOOLA</span>
        </div>
      );
    case 'qiyuwang':
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span className="text-[11px] font-black tracking-wide text-[#1D4ED8]">DORADO</span>
          <span className="mt-0.5 text-[9px] font-semibold text-blue-700">旗鱼王</span>
        </div>
      );
    default:
      return (
        <div className="flex flex-col items-center justify-center leading-none">
          <span
            className="max-w-[64px] truncate text-[12px] font-black tracking-wide"
            style={{ color: brand.accentColor || '#140B8C' }}
          >
            {brand.name}
          </span>
          <span className="mt-0.5 max-w-[64px] truncate text-[9px] font-semibold text-slate-600">
            {brand.cnName}
          </span>
        </div>
      );
  }
}
