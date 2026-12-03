import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Gift, History, Medal, ShieldCheck, Trophy } from 'lucide-react';
import DashboardLayout from '../../layouts/DashboardLayout';
import StatCard from '../../components/StatCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import api, { getErrorMessage } from '../../services/api';

export default function RewardsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [redeemingId, setRedeemingId] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadRewards = async () => {
    setLoading(true);
    setError('');
    try {
      const { data: res } = await api.get('/rewards/summary');
      setData(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRewards();
  }, []);

  const handleRedeem = async (catalogId) => {
    setRedeemingId(catalogId);
    setMessage('');
    setError('');
    try {
      const { data: res } = await api.post('/rewards/redeem', { catalog_id: catalogId });
      setMessage(res.message);
      loadRewards();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setRedeemingId('');
    }
  };

  return (
    <DashboardLayout title="EcoPoints & Rewards" subtitle="Earn verified rewards for every kilogram safely recycled">
      {loading ? (
        <LoadingSpinner label="Loading rewards & leaderboard..." />
      ) : (
        <div className="space-y-6">
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
            <p>
              <strong>Verified Rewards Policy:</strong> EcoPoints are awarded strictly after physical collection is weighed and the recycling centre verifies completion (<em>Recycling Completed</em>).
            </p>
          </div>

          {message && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</div>}
          {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard title="Available EcoPoints" value={data.summary.available_points} icon={Award} accent="forest" />
            <StatCard title="Total Points Earned" value={data.summary.total_earned} icon={Trophy} />
            <StatCard title="Points Redeemed" value={data.summary.total_redeemed} icon={Gift} accent="amber" />
          </div>

          {/* Redeem Catalog */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Gift className="h-5 w-5 text-emerald-600" />
              <span>Rewards Redemption Catalog</span>
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {data.catalog.map((item) => {
                const canAfford = data.summary.available_points >= item.points_cost;
                return (
                  <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 p-4">
                    <div>
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                        {item.category}
                      </span>
                      <h3 className="mt-2.5 text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="mt-1.5 text-xs text-slate-500">{item.description}</p>
                    </div>
                    <div className="mt-4 border-t border-slate-100 pt-3">
                      <p className="text-sm font-extrabold text-emerald-800">{item.points_cost} EcoPoints</p>
                      <button
                        disabled={!canAfford || redeemingId === item.id}
                        onClick={() => handleRedeem(item.id)}
                        className="mt-2 w-full rounded-xl bg-emerald-600 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
                      >
                        {redeemingId === item.id ? 'Redeeming...' : canAfford ? 'Redeem Now' : 'Insufficient Points'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Achievement Badges */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Medal className="h-5 w-5 text-emerald-600" />
              <span>Recycling Achievement Badges</span>
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {data.badges.map((badge) => (
                <div
                  key={badge.id}
                  className={`rounded-2xl border p-4 ${
                    badge.unlocked ? 'border-emerald-300 bg-emerald-50/60' : 'border-slate-200 bg-slate-50/70 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                      {badge.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                    {badge.unlocked && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                  </div>
                  <h3 className="mt-2 text-sm font-bold text-slate-900">{badge.name}</h3>
                  <p className="mt-1 text-xs text-slate-600">{badge.description}</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${badge.progress_pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-12">
            {/* Points History */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <History className="h-5 w-5 text-emerald-600" />
                <span>Recycling & Points History</span>
              </h2>
              {data.history.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">No reward transactions yet.</p>
              ) : (
                <div className="mt-4 divide-y divide-slate-100">
                  {data.history.map((row) => (
                    <div key={row.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-900">{row.description}</p>
                        <p className="text-xs text-slate-500">{new Date(row.created_at).toLocaleString()}</p>
                      </div>
                      <span
                        className={`font-bold ${
                          row.transaction_type === 'redeemed' ? 'text-rose-600' : 'text-emerald-700'
                        }`}
                      >
                        {row.transaction_type === 'redeemed' ? `-${row.points}` : `+${row.points}`} pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Monthly Leaderboard */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Trophy className="h-5 w-5 text-amber-500" />
                <span>Monthly Recycling Leaderboard</span>
              </h2>
              <div className="mt-4 space-y-2.5">
                {data.leaderboard.map((entry) => (
                  <div
                    key={entry.user_id}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-950 text-xs font-bold text-white">
                        #{entry.rank}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{entry.full_name}</p>
                        <p className="text-xs text-slate-500">
                          {entry.completed_pickups} pickups • {entry.total_kg} kg
                        </p>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-emerald-700">{entry.lifetime_points} pts</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
