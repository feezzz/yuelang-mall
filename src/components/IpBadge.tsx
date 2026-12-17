import {
  Crown,
  Flame,
  Heart,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Waves,
  Zap,
} from 'lucide-react';
import { IpCollection } from '../types/mall';

interface IpBadgeProps {
  ip: IpCollection;
  size?: 'sm' | 'md';
}

export function IpBadge({ ip, size = 'md' }: IpBadgeProps) {
  const boxSize = size === 'sm' ? 'h-11 w-11' : 'h-12 w-12';
  const iconSize = size === 'sm' ? 18 : 20;

  const renderEmblem = () => {
    switch (ip.id) {
      case 'pony':
        return <Sparkles size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'kuromi':
        return <Crown size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'pochacco':
        return <Waves size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'melody':
        return <Heart size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'hangyodon':
        return <Sun size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'chiikawa':
        return <Star size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'dragon':
        return <Flame size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'club-pro':
        return <ShieldCheck size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      case 'cute-pack':
        return <Zap size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
      default:
        return <Sparkles size={iconSize} style={{ color: ip.accentColor }} strokeWidth={2.2} />;
    }
  };

  return (
    <div
      className={`relative flex ${boxSize} items-center justify-center rounded-full border border-white shadow-xs transition-transform active:scale-95`}
      style={{
        background: `radial-gradient(circle at 30% 25%, #FFFFFF 0%, ${ip.bgColor} 78%)`,
        boxShadow: `0 2px 8px -2px ${ip.accentColor}30`,
      }}
    >
      {renderEmblem()}
      {ip.tag && (
        <span
          className="absolute -top-1 -right-1 rounded-full px-1.5 py-0.5 text-[8px] font-bold leading-none text-white shadow-xs"
          style={{ backgroundColor: ip.accentColor }}
        >
          {ip.tag}
        </span>
      )}
    </div>
  );
}
