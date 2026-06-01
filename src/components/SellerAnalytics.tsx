import React, { useState, useEffect } from 'react';
import { 
  BarChart3, TrendingUp, Users, DollarSign, 
  ArrowUpRight, ArrowDownRight, Calendar,
  Activity, Target, Award
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, 
  Tooltip, ResponsiveContainer, LineChart, Line,
  AreaChart, Area
} from 'recharts';

interface AnalyticsData {
  views: number;
  orders: number;
  earnings: number;
  conversionRate: number;
  trends: { date: string; views: number }[];
}

export default function SellerAnalytics({ sellerId }: { sellerId: number }) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/seller/analytics/${sellerId}`)
      .then(res => res.json())
      .then(setData)
      .finally(() => setLoading(false));
  }, [sellerId]);

  if (loading) return <div className="h-96 flex items-center justify-center text-zinc-500 italic font-serif">Analyzing performance...</div>;
  if (!data) return null;

  const stats = [
    { label: 'Profile Views', value: data.views, icon: Users, color: 'text-blue-500', trend: '+12%' },
    { label: 'Total Orders', value: data.orders, icon: Target, color: 'text-emerald-500', trend: '+5%' },
    { label: 'Total Earnings', value: `$${data.earnings.toLocaleString()}`, icon: DollarSign, color: 'text-rose-500', trend: '+18%' },
    { label: 'Conversion Rate', value: `${data.conversionRate.toFixed(1)}%`, icon: Activity, color: 'text-amber-500', trend: '+2%' },
  ];

  return (
    <div className="space-y-8 md:space-y-12">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white/5 rounded-[32px] p-8 border border-white/10 backdrop-blur-xl relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-6 opacity-10 group-hover:opacity-20 transition-opacity">
              <stat.icon className="w-12 h-12" />
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-xl bg-white/5 ${stat.color}`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-zinc-500">{stat.label}</span>
              </div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-display font-light">{stat.value}</div>
                <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 bg-emerald-500/10 px-2 py-1 rounded-full">
                  <ArrowUpRight className="w-3 h-3" /> {stat.trend}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Views Trend */}
        <div className="bg-white/5 rounded-[48px] p-10 border border-white/10 backdrop-blur-xl space-y-8">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-xl font-display italic">Profile Traffic</h3>
              <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Last 7 Days</p>
            </div>
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
              <TrendingUp className="w-5 h-5 text-rose-500" />
            </div>
          </div>
          
          <div className="h-[300px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.trends}>
                <defs>
                  <linearGradient id="colorViews" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis 
                  dataKey="date" 
                  stroke="#71717a" 
                  fontSize={10} 
                  tickLine={false} 
                  axisLine={false}
                  tickFormatter={(str) => new Date(str).toLocaleDateString(undefined, { weekday: 'short' })}
                />
                <YAxis stroke="#71717a" fontSize={10} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '16px' }}
                  itemStyle={{ color: '#f43f5e' }}
                />
                <Area type="monotone" dataKey="views" stroke="#f43f5e" fillOpacity={1} fill="url(#colorViews)" strokeWidth={3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Conversion Insights */}
        <div className="bg-white/5 rounded-[48px] p-10 border border-white/10 backdrop-blur-xl space-y-8">
          <div className="flex justify-between items-center">
            <div className="space-y-1">
              <h3 className="text-xl font-display italic">Conversion Funnel</h3>
              <p className="text-xs text-zinc-500 uppercase tracking-widest font-bold">Performance Metrics</p>
            </div>
            <div className="p-3 bg-white/5 rounded-2xl border border-white/10">
              <Award className="w-5 h-5 text-amber-500" />
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex justify-between text-xs uppercase tracking-widest font-bold">
                <span className="text-zinc-500">Profile to Order</span>
                <span className="text-white">{data.conversionRate.toFixed(1)}%</span>
              </div>
              <div className="h-2 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-rose-500 rounded-full transition-all duration-1000" 
                  style={{ width: `${Math.min(data.conversionRate * 5, 100)}%` }} 
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-bold mb-2">Avg. Response</div>
                <div className="text-xl font-display">1.4h</div>
              </div>
              <div className="p-6 bg-white/5 rounded-3xl border border-white/10">
                <div className="text-zinc-500 text-[10px] uppercase tracking-widest font-bold mb-2">Repeat Clients</div>
                <div className="text-xl font-display">24%</div>
              </div>
            </div>

            <div className="p-6 bg-rose-500/10 rounded-3xl border border-rose-500/20">
              <p className="text-xs text-rose-200 font-serif italic leading-relaxed">
                "Your profile views are up 12% this week. Consider updating your portfolio media to maintain this momentum."
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
