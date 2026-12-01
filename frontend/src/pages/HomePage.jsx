import { useCallback, useEffect, useState } from 'react';
import { Compass, RotateCcw, Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import { apiFetch } from '../utils/api';
import PackageCard from '../components/PackageCard';

const CATEGORIES = [
  'All',
  'Adventure',
  'Cultural',
  'Beach & Island',
  'Mountain & Trek',
  'Wildlife',
  'Luxury',
  'City Escape',
];

const DURATION_OPTIONS = [
  { label: 'Any Duration', min: '', max: '' },
  { label: 'Short Escape (1–4 days)', min: '1', max: '4' },
  { label: 'Classic Week (5–7 days)', min: '5', max: '7' },
  { label: 'Extended Expedition (8+ days)', min: '8', max: '' },
];

export default function HomePage() {
  const [packages, setPackages] = useState([]);
  const [facets, setFacets] = useState({ destinations: [], categories: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [destination, setDestination] = useState('');
  const [durationIdx, setDurationIdx] = useState('0');
  const [maxBudget, setMaxBudget] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('rating');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const loadPackages = useCallback(async (overrides = {}) => {
    setLoading(true);
    setError('');
    try {
      const destVal = overrides.destination ?? destination;
      const durVal = DURATION_OPTIONS[Number(overrides.durationIdx ?? durationIdx)] || DURATION_OPTIONS[0];
      const budgetVal = overrides.maxBudget ?? maxBudget;
      const catVal = overrides.category ?? category;
      const sortVal = overrides.sort ?? sort;
      const availVal = overrides.onlyAvailable ?? onlyAvailable;

      const params = new URLSearchParams();
      if (destVal.trim()) params.set('destination', destVal.trim());
      if (durVal.min) params.set('minDuration', durVal.min);
      if (durVal.max) params.set('maxDuration', durVal.max);
      if (budgetVal) params.set('maxBudget', budgetVal);
      if (catVal && catVal !== 'All') params.set('category', catVal);
      if (sortVal) params.set('sort', sortVal);
      if (availVal) params.set('onlyAvailable', 'true');

      const data = await apiFetch(`/packages?${params.toString()}`);
      setPackages(data.packages || []);
      if (data.facets) setFacets(data.facets);
    } catch (err) {
      setError(err.message || 'Unable to load tour packages.');
    } finally {
      setLoading(false);
    }
  }, [destination, durationIdx, maxBudget, category, sort, onlyAvailable]);

  useEffect(() => {
    loadPackages();
  }, [category, sort, onlyAvailable]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    loadPackages();
  };

  const handleReset = () => {
    setDestination('');
    setDurationIdx('0');
    setMaxBudget('');
    setCategory('All');
    setSort('rating');
    setOnlyAvailable(false);
    loadPackages({
      destination: '',
      durationIdx: '0',
      maxBudget: '',
      category: 'All',
      sort: 'rating',
      onlyAvailable: false,
    });
  };

  return (
    <>
      <section className="hero">
        <div className="container">
          <div className="hero-eyebrow">
            <Sparkles size={15} />
            Curated Small-Group Expeditions by Verified Agencies
          </div>
          <h1 className="hero-title">
            Discover crafted tour packages built for curious travellers.
          </h1>
          <p className="hero-subtitle">
            Browse day-by-day itineraries, check live seat availability, reserve instantly, and
            read verified traveller reviews.
          </p>

          <form className="search-panel" onSubmit={handleSearchSubmit}>
            <div className="search-grid">
              <div className="field">
                <label htmlFor="search-destination">Destination or Country</label>
                <input
                  id="search-destination"
                  className="input"
                  type="text"
                  placeholder="e.g. Kyoto, Switzerland, Bali, Ladakh..."
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="search-duration">Duration</label>
                <select
                  id="search-duration"
                  className="select"
                  value={durationIdx}
                  onChange={(e) => setDurationIdx(e.target.value)}
                >
                  {DURATION_OPTIONS.map((opt, idx) => (
                    <option key={opt.label} value={String(idx)}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="search-budget">Max Budget (USD)</label>
                <input
                  id="search-budget"
                  className="input"
                  type="number"
                  min="100"
                  step="50"
                  placeholder="Any budget"
                  value={maxBudget}
                  onChange={(e) => setMaxBudget(e.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="search-sort">Sort By</label>
                <select
                  id="search-sort"
                  className="select"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                >
                  <option value="rating">Top Rated</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="date_asc">Earliest Departure</option>
                  <option value="duration_asc">Shortest Duration</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-accent">
                  <Search size={16} />
                  Search
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={handleReset}
                  title="Reset all filters"
                >
                  <RotateCcw size={16} />
                </button>
              </div>
            </div>

            <div className="chips-row">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`chip ${category === cat ? 'active' : ''}`}
                  onClick={() => setCategory(cat)}
                >
                  {cat}
                </button>
              ))}

              <label
                style={{
                  marginLeft: 'auto',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                  fontSize: '0.86rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  color: 'var(--ink-muted)',
                }}
              >
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                />
                Available seats only
              </label>
            </div>
          </form>

          {facets.destinations?.length > 0 && (
            <div className="chips-row" style={{ marginTop: 14 }}>
              <span style={{ fontSize: '0.82rem', color: 'var(--ink-soft)', fontWeight: 600 }}>
                Popular:
              </span>
              {facets.destinations.slice(0, 6).map((dest) => (
                <button
                  key={dest}
                  type="button"
                  className="chip"
                  style={{ fontSize: '0.79rem', padding: '4px 11px' }}
                  onClick={() => {
                    setDestination(dest);
                    loadPackages({ destination: dest });
                  }}
                >
                  {dest}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <main className="container section">
        <div className="section-header">
          <div>
            <h2 style={{ fontSize: '1.75rem' }}>
              {category === 'All' ? 'All Curated Tour Packages' : `${category} Tours`}
            </h2>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginTop: 4 }}>
              {loading
                ? 'Searching tours...'
                : `${packages.length} tour package${packages.length === 1 ? '' : 's'} matching your criteria`}
            </p>
          </div>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, color: 'var(--ink-soft)', fontSize: '0.85rem' }}>
            <SlidersHorizontal size={15} />
            Live seat validation & instant confirmation
          </div>
        </div>

        {error && (
          <div className="panel" style={{ borderColor: '#fecaca', background: 'var(--danger-soft)', color: 'var(--danger)' }}>
            {error}
          </div>
        )}

        {!loading && packages.length === 0 ? (
          <div className="panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
            <Compass size={38} color="var(--ink-soft)" style={{ marginBottom: 12 }} />
            <h3 style={{ marginBottom: 8 }}>No tours match your filters</h3>
            <p style={{ color: 'var(--ink-muted)', marginBottom: 18 }}>
              Try broadening your budget, duration, or destination keywords.
            </p>
            <button type="button" className="btn btn-primary" onClick={handleReset}>
              Clear Filters
            </button>
          </div>
        ) : (
          <div className="cards-grid">
            {packages.map((pkg) => (
              <PackageCard key={pkg._id} pkg={pkg} />
            ))}
          </div>
        )}
      </main>
    </>
  );
}
