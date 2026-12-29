import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type Props = {
  title: string;
  description: string;
  path: string;
  dataKey: string;
  emptyText: string;
};

type ResponseData = Record<string, unknown[]>;

function formatValue(value: unknown): string {
  if (Array.isArray(value)) return value.map(formatValue).join(', ');
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    if (typeof record.name === 'string') return record.name;
  }
  return String(value);
}

export function CapabilityCard({ title, description, path, dataKey, emptyText }: Props) {
  const [items, setItems] = useState<unknown[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setItems(null);
    setError(false);

    getJson<ResponseData>(path)
      .then((data) => {
        if (active) setItems(Array.isArray(data[dataKey]) ? data[dataKey] : []);
      })
      .catch(() => {
        if (active) setError(true);
      });

    return () => {
      active = false;
    };
  }, [path, dataKey]);

  return (
    <section className="card h-100">
      <div className="card-body">
        <h2 className="h4">{title}</h2>
        <p>{description}</p>
        {error ? (
          <p role="alert">Unable to load {title.toLowerCase()}. Please try again.</p>
        ) : items === null ? (
          <p role="status">Loading {title.toLowerCase()}...</p>
        ) : items.length === 0 ? (
          <p>{emptyText}</p>
        ) : (
          <ul className="list-group">
            {items.map((item, index) => (
              <li className="list-group-item" key={index}>
                {item && typeof item === 'object'
                  ? Object.values(item as Record<string, unknown>)
                    .filter((value) => typeof value !== 'object' || Array.isArray(value))
                    .map(formatValue)
                    .join(' — ')
                  : formatValue(item)}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
