import { Lock, Receipt, RefreshCw, ShieldCheck } from 'lucide-react';

export function TrustStrip() {
  const items = [
    {
      icon: RefreshCw,
      title: 'Invoice-Synced Stock',
      detail: 'Counter sales update live availability',
    },
    {
      icon: ShieldCheck,
      title: 'Exact Strength & Form',
      detail: 'No dose inference or auto-substitution',
    },
    {
      icon: Receipt,
      title: 'Delivered Total Transparency',
      detail: 'Item + delivery compared upfront',
    },
    {
      icon: Lock,
      title: 'Staff-Only Rx Review',
      detail: 'Cold-chain & controlled excluded from MVP',
    },
  ];

  return (
    <section
      className="trust-strip"
      aria-label="Clinical safety and transparency standards"
    >
      <div className="container trust-strip-grid">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.title} className="trust-item">
              <Icon size={15} aria-hidden="true" />
              <span>{item.title}</span>
              <span style={{ fontWeight: 400, opacity: 0.9 }}>
                — {item.detail}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
