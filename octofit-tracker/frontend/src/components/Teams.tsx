import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const loadTeams = () => getJson<{ teams: unknown[] }>('/api/teams');

export default function Teams() {
  return (
    <CapabilityCard
      title="Teams"
      description="Manage teams and members."
      load={loadTeams}
      dataKey="teams"
      emptyText="No teams found."
    />
  );
}
