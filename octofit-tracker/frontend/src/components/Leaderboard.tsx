import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const loadLeaderboard = () => getJson<{ leaderboard: unknown[] }>('/api/leaderboard');

export default function Leaderboard() {
  return (
    <CapabilityCard
      title="Leaderboard"
      description="Compare team point totals."
      load={loadLeaderboard}
      dataKey="leaderboard"
      emptyText="No leaderboard scores found."
    />
  );
}
