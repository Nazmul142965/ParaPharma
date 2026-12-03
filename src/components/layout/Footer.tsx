export function Footer() {
  return (
    <footer className="app-footer">
      <div className="container footer-inner">
        <div className="stack-sm" style={{ gap: '4px' }}>
          <div>
            <strong>ParaPharma</strong> · Aethermind 2026 Static Capability
            Showcase · Aligned with <strong>SDG 3 Target 3.8</strong>{' '}
            (accessible, safe neighbourhood medicines)
          </div>
          <div>
            Sample-data-only frontend: all pharmacy listings, stock batches,
            invoices, and orders run purely in-browser with no backend and no
            patient records stored.
          </div>
        </div>
        <div>
          <span className="badge badge-accent">
            Simulated Pathao Rider Pilot · Non-Cold-Chain / Non-Controlled Only
          </span>
        </div>
      </div>
    </footer>
  );
}
