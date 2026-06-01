export type RecentItem = {
  id: number;
  type: 'gig' | 'request';
  title: string;
  price?: number;
  budget?: number;
  seller_name?: string;
  finder_name?: string;
  category: string;
  timestamp: number;
};

const STORAGE_KEY = 'amore_recently_viewed';
const MAX_ITEMS = 10;

export const trackView = (item: Omit<RecentItem, 'timestamp'>) => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    let items: RecentItem[] = stored ? JSON.parse(stored) : [];

    // Remove existing entry for the same item
    items = items.filter(i => !(i.id === item.id && i.type === item.type));

    // Add to the beginning
    items.unshift({ ...item, timestamp: Date.now() });

    // Limit to MAX_ITEMS
    items = items.slice(0, MAX_ITEMS);

    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Error tracking view:', e);
  }
};

export const getRecentViews = (): RecentItem[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error('Error getting recent views:', e);
    return [];
  }
};
