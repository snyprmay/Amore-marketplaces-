export enum SellerRankLevel {
  BRONZE = 'Bronze',
  SILVER = 'Silver',
  GOLD = 'Gold',
  PLATINUM = 'Platinum'
}

export interface SellerRank {
  level: SellerRankLevel;
  title: string;
  badge_color: string;
  icon: string;
}

export const SELLER_RANKS: Record<SellerRankLevel, SellerRank> = {
  [SellerRankLevel.BRONZE]: {
    level: SellerRankLevel.BRONZE,
    title: 'Rising Star',
    badge_color: 'amber',
    icon: 'Shield'
  },
  [SellerRankLevel.SILVER]: {
    level: SellerRankLevel.SILVER,
    title: 'Elite Partner',
    badge_color: 'zinc',
    icon: 'ShieldCheck'
  },
  [SellerRankLevel.GOLD]: {
    level: SellerRankLevel.GOLD,
    title: 'Master Companion',
    badge_color: 'yellow',
    icon: 'Crown'
  },
  [SellerRankLevel.PLATINUM]: {
    level: SellerRankLevel.PLATINUM,
    title: 'Amore Ambassador',
    badge_color: 'rose',
    icon: 'Gem'
  }
};

export function calculateSellerRank(stats: {
  successful_orders: number;
  total_earnings: number;
  rating: number;
  days_active: number;
  returning_clients_count: number;
  returning_clients_percentage: number;
}): SellerRank {
  const { successful_orders, total_earnings, rating, days_active, returning_clients_count, returning_clients_percentage } = stats;

  // Platinum Rank: 50 orders, $15000 made, 90 days activity, 60% returning client
  if (successful_orders >= 50 && total_earnings >= 15000 && days_active >= 90 && returning_clients_percentage >= 60) {
    return SELLER_RANKS[SellerRankLevel.PLATINUM];
  }

  // Gold Rank: 20 successful orders, $5000 earning over 90 days, 5 star review, 10 returning client
  if (successful_orders >= 20 && total_earnings >= 5000 && days_active >= 90 && rating >= 4.8 && returning_clients_count >= 10) {
    return SELLER_RANKS[SellerRankLevel.GOLD];
  }

  // Silver Rank: 5 successful order $400 earning and 5 star review
  if (successful_orders >= 5 && total_earnings >= 400 && rating >= 4.5) {
    return SELLER_RANKS[SellerRankLevel.SILVER];
  }

  // Default Bronze
  return SELLER_RANKS[SellerRankLevel.BRONZE];
}
