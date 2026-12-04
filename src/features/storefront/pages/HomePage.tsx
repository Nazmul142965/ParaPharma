import { ArrowRight, BadgeCheck, MapPin, Receipt, Search, Truck } from 'lucide-react';
import { useState } from 'react';
import { navigate, paths } from '../../../app/router';
import { PRODUCTS } from '../../../data/catalog';
import { isExcludedProduct } from '../../../domain/rules';
import { Card } from '../../../shared/ui';
import { useApp } from '../../../state';
import { selectArea } from '../../../state/selectors';
import { ProductCard } from '../components/ProductCard';

const QUICK = ['Napa', 'নাপা', 'Seclo', 'pyarasitamol', 'Azithrocin'];

export function HomePage() {
  const { state } = useApp();
  const [q, setQ] = useState('');
  const area = selectArea(state);
  const popular = PRODUCTS.filter((p) => !isExcludedProduct(p)).slice(0, 6);

  return (
    <div>
      <section className="hero">
        <span className="badge" style={{ background: 'rgba(255,255,255,0.12)', color: '#fff' }}>
          <MapPin size={12} /> Searching near {area.name}
        </span>
        <h1 style={{ marginTop: 14 }}>Find your medicine at a nearby pharmacy — in stock, right now.</h1>
        <p>Compare real stock and the full delivered price across verified neighbourhood pharmacies. Search in English or বাংলা.</p>

        <form
          className="search-box"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            navigate(paths.search(q.trim()));
          }}
        >
          <div className="search-field">
            <Search size={20} />
            <input
              aria-label="Search medicine"
              placeholder="Medicine name, e.g. Napa or নাপা"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              autoFocus
            />
          </div>
          <button className="btn btn-accent btn-lg" type="submit">Search</button>
        </form>

        <div className="chips" style={{ marginTop: 16 }}>
          {QUICK.map((term) => (
            <button key={term} className="chip" onClick={() => navigate(paths.search(term))}>{term}</button>
          ))}
        </div>
      </section>

      <h2 className="section-title">How it works</h2>
      <div className="grid-3">
        {[
          { icon: Search, t: 'Search & pick exact strength', d: 'Choose the precise strength, form and quantity you need. We never substitute.' },
          { icon: BadgeCheck, t: 'Compare verified pharmacies', d: 'See who has stock now, distance and the total price including delivery.' },
          { icon: Truck, t: 'Reserve, then pick up or get delivery', d: 'Stock is held for you while the pharmacist confirms and packs it.' },
        ].map((s, i) => (
          <Card key={s.t} pad>
            <div className="how-step">
              <span className="how-num">{i + 1}</span>
              <div>
                <h3>{s.t}</h3>
                <p className="muted" style={{ marginTop: 4, fontSize: 14 }}>{s.d}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <div className="row-between section-title">
        <h2>Common medicines</h2>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate(paths.search())}>
          Browse all <ArrowRight size={14} />
        </button>
      </div>
      <div className="grid-2">
        {popular.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>

      <Card pad style={{ marginTop: 40 }}>
        <div className="row wrap">
          <span className="pill-icon"><Receipt size={22} /></span>
          <div className="grow">
            <h3>Stock comes straight from pharmacy invoices</h3>
            <p className="muted" style={{ fontSize: 14 }}>Every counter sale updates what you see. Listings not reconfirmed in 24h are clearly flagged.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
