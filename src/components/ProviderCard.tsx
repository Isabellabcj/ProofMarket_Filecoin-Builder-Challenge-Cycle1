"use client";

import type { Provider } from "@/lib/synapse";

interface ProviderCardProps {
  provider: Provider;
  onSelect: (provider: Provider) => void;
}

function parseLocation(loc: string) {
  const parts: Record<string, string> = {};
  loc.split(";").forEach((p) => {
    const [k, v] = p.split("=");
    if (k && v) parts[k] = v;
  });
  return { city: parts.L ?? "", country: parts.C ?? "" };
}

function formatPrice(wei: bigint): string {
  const tFIL = Number(wei) / 1e18;
  if (tFIL >= 1) return `${tFIL.toFixed(2)} tFIL`;
  if (tFIL >= 0.001) return `${(tFIL * 1000).toFixed(1)} mFIL`;
  return `${(tFIL * 1_000_000).toFixed(0)} μFIL`;
}

function formatCapacity(extra: Record<string, string> | undefined): string | null {
  if (!extra) return null;
  const cap = extra.capacityTib || extra.capacity_tib || extra["capacityTib"];
  if (!cap) return null;
  const hex = cap.startsWith("0x") ? cap : "0x" + Buffer.from(cap, "utf8").toString("hex");
  try {
    const val = parseInt(hex, 16);
    if (val > 0) return val >= 1000 ? `${(val / 1000).toFixed(1)} PiB` : `${val} TiB`;
  } catch {
    return null;
  }
  return null;
}

export default function ProviderCard({ provider, onSelect }: ProviderCardProps) {
  const loc = parseLocation(provider.pdp.location);
  const price = formatPrice(provider.pdp.storagePricePerTibPerDay);
  const capacity = formatCapacity(provider.pdp.extraCapabilities);
  const provingPeriod = Number(provider.pdp.minProvingPeriodInEpochs);
  const provingDays = (provingPeriod * 30) / 8640;

  const flag = loc.country
    ? String.fromCodePoint(...[...loc.country.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 0x41))
    : "";

  return (
    <div className="provider-card">
      <div className="provider-card-header">
        <div className="provider-name-row">
          <h3 className="provider-name">{flag} {provider.name}</h3>
        </div>
        <span className="provider-id">#{provider.id.toString()}</span>
      </div>

      {provider.description && (
        <p className="provider-desc">{provider.description}</p>
      )}

      <div className="provider-meta">
        {loc.city && loc.country && (
          <div className="provider-meta-item">
            <span className="meta-label">Location</span>
            <span className="meta-value">{loc.city}, {loc.country}</span>
          </div>
        )}
        <div className="provider-meta-item">
          <span className="meta-label">Price</span>
          <span className="meta-value price">{price}<span className="meta-unit"> /TiB/day</span></span>
        </div>
        {capacity && (
          <div className="provider-meta-item">
            <span className="meta-label">Capacity</span>
            <span className="meta-value">{capacity}</span>
          </div>
        )}
        <div className="provider-meta-item">
          <span className="meta-label">Proving period</span>
          <span className="meta-value">{provingDays > 1 ? `${provingDays} days` : `${provingPeriod} epochs`}</span>
        </div>
      </div>

      <button className="btn-primary provider-select" onClick={() => onSelect(provider)}>
        Select Provider
      </button>
    </div>
  );
}
