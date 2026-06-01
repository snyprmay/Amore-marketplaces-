import React from 'react';
import { Star, Shield, ShieldCheck, Crown, Gem, CheckCircle2, Award } from 'lucide-react';
import { SellerRank, SellerRankLevel, SELLER_RANKS } from '../types';

interface SellerRankBadgeProps {
  rank: SellerRank;
}

export const SellerRankBadge: React.FC<SellerRankBadgeProps> = ({ rank: rankProp }) => {
  if (!rankProp) return null;

  // Handle string rank from database
  const rank = typeof rankProp === 'string' 
    ? SELLER_RANKS[rankProp.charAt(0).toUpperCase() + rankProp.slice(1) as SellerRankLevel] || SELLER_RANKS[SellerRankLevel.BRONZE]
    : rankProp;

  const getColors = (color: string) => {
    switch (color) {
      case 'amber':
        return 'from-amber-500/20 to-amber-500/5 text-amber-500 border-amber-500/20';
      case 'zinc':
        return 'from-zinc-400/20 to-zinc-400/5 text-zinc-400 border-zinc-400/20';
      case 'yellow':
        return 'from-yellow-500/20 to-yellow-500/5 text-yellow-500 border-yellow-500/20';
      case 'rose':
        return 'from-rose-500/20 to-rose-500/5 text-rose-500 border-rose-500/20';
      case 'indigo':
        return 'from-indigo-500/20 to-indigo-500/5 text-indigo-500 border-indigo-500/20';
      case 'amber-gold':
        return 'from-amber-500/30 to-amber-200/10 text-amber-400 border-amber-500/30 shadow-[0_0_15px_rgba(245,158,11,0.2)]';
      case 'purple-celebrity':
        return 'from-purple-600/30 to-fuchsia-600/10 text-purple-400 border-purple-500/30 shadow-[0_0_20px_rgba(168,85,247,0.3)]';
      default:
        return 'from-emerald-500/20 to-emerald-500/5 text-emerald-500 border-emerald-500/20';
    }
  };

  const Icon = () => {
    switch (rank.level) {
      case SellerRankLevel.BRONZE:
        return <Shield className="w-3 h-3 fill-current" />;
      case SellerRankLevel.SILVER:
        return <ShieldCheck className="w-3 h-3 fill-current" />;
      case SellerRankLevel.GOLD:
        return <Crown className="w-3 h-3 fill-current" />;
      case SellerRankLevel.PLATINUM:
        return <Gem className="w-3 h-3 fill-current" />;
      case 4: // Pro
        return <CheckCircle2 className="w-3 h-3 fill-current" />;
      case 5: // Celebrity
        return <Award className="w-3 h-3 fill-current" />;
      default:
        return <Star className="w-3 h-3 fill-current" />;
    }
  };

  return (
    <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full border bg-gradient-to-r ${getColors(rank.badge_color)} text-[9px] font-bold uppercase tracking-wider backdrop-blur-md`}>
      <Icon />
      {rank.title}
    </div>
  );
};
