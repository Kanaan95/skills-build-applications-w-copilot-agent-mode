import { CapabilityCard } from './CapabilityCard.js';
import { getJson } from '../api/client.js';

const loadActivities = () => getJson<{ activities: unknown[] }>('/api/activities');

export default function Activities() {
  return (
    <CapabilityCard
      title="Activities"
      description="Track student activity minutes and points."
      load={loadActivities}
      dataKey="activities"
      emptyText="No activities found."
    />
  );
}
