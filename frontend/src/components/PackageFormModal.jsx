import { useEffect, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';

const CATEGORIES = [
  'Adventure',
  'Cultural',
  'Beach & Island',
  'Mountain & Trek',
  'Wildlife',
  'Luxury',
  'City Escape',
];

function toDateInput(val) {
  if (!val) return '';
  return new Date(val).toISOString().slice(0, 10);
}

const emptyDay = (dayNum) => ({
  day: dayNum,
  title: '',
  description: '',
  activitiesText: '',
  meals: 'Breakfast included',
  accommodation: '',
});

export default function PackageFormModal({ initialPackage, onClose, onSave, busy }) {
  const isEditing = Boolean(initialPackage);

  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [country, setCountry] = useState('');
  const [durationDays, setDurationDays] = useState(5);
  const [price, setPrice] = useState(1200);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [seatLimit, setSeatLimit] = useState(14);
  const [category, setCategory] = useState('Adventure');
  const [status, setStatus] = useState('published');
  const [coverImage, setCoverImage] = useState(
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80'
  );
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [highlightsText, setHighlightsText] = useState('');
  const [inclusionsText, setInclusionsText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');
  const [itinerary, setItinerary] = useState([emptyDay(1)]);

  useEffect(() => {
    if (initialPackage) {
      setTitle(initialPackage.title || '');
      setDestination(initialPackage.destination || '');
      setCountry(initialPackage.country || '');
      setDurationDays(initialPackage.durationDays || 5);
      setPrice(initialPackage.price || 1000);
      setStartDate(toDateInput(initialPackage.startDate));
      setEndDate(toDateInput(initialPackage.endDate));
      setSeatLimit(initialPackage.seatLimit || 12);
      setCategory(initialPackage.category || 'Adventure');
      setStatus(initialPackage.status || 'published');
      setCoverImage(initialPackage.coverImage || '');
      setSummary(initialPackage.summary || '');
      setDescription(initialPackage.description || '');
      setHighlightsText((initialPackage.highlights || []).join('\n'));
      setInclusionsText((initialPackage.inclusions || []).join('\n'));
      setExclusionsText((initialPackage.exclusions || []).join('\n'));
      setItinerary(
        initialPackage.itinerary?.length
          ? initialPackage.itinerary.map((d, i) => ({
              day: d.day || i + 1,
              title: d.title || '',
              description: d.description || '',
              activitiesText: (d.activities || []).join(', '),
              meals: d.meals || '',
              accommodation: d.accommodation || '',
            }))
          : [emptyDay(1)]
      );
    } else {
      const start = new Date(Date.now() + 20 * 86400000);
      const end = new Date(Date.now() + 24 * 86400000);
      setStartDate(toDateInput(start));
      setEndDate(toDateInput(end));
    }
  }, [initialPackage]);

  const updateDay = (index, field, value) => {
    setItinerary((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addDay = () => {
    setItinerary((prev) => [...prev, emptyDay(prev.length + 1)]);
  };

  const removeDay = (index) => {
    setItinerary((prev) =>
      prev
        .filter((_, idx) => idx !== index)
        .map((item, idx) => ({ ...item, day: idx + 1 }))
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const splitLines = (text) =>
      text
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

    const payload = {
      title: title.trim(),
      destination: destination.trim(),
      country: country.trim(),
      durationDays: Number(durationDays),
      price: Number(price),
      startDate,
      endDate,
      seatLimit: Number(seatLimit),
      category,
      status,
      coverImage: coverImage.trim(),
      summary: summary.trim(),
      description: description.trim(),
      highlights: splitLines(highlightsText),
      inclusions: splitLines(inclusionsText),
      exclusions: splitLines(exclusionsText),
      itinerary: itinerary.map((d, idx) => ({
        day: idx + 1,
        title: d.title.trim(),
        description: d.description.trim(),
        activities: d.activitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        meals: d.meals.trim(),
        accommodation: d.accommodation.trim(),
      })),
    };

    onSave(payload);
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <h2 style={{ fontSize: '1.5rem' }}>
            {isEditing ? 'Edit Tour Package' : 'Publish New Tour Package'}
          </h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="field">
            <label htmlFor="pkg-title">Package Title</label>
            <input
              id="pkg-title"
              className="input"
              required
              placeholder="e.g. Kyoto Heritage & Arashiyama Tea Sanctuary"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="pkg-dest">Destination</label>
              <input
                id="pkg-dest"
                className="input"
                required
                placeholder="Kyoto"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-country">Country</label>
              <input
                id="pkg-country"
                className="input"
                required
                placeholder="Japan"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-cat">Category</label>
              <select
                id="pkg-cat"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            <div className="field">
              <label htmlFor="pkg-price">Price (USD)</label>
              <input
                id="pkg-price"
                className="input"
                type="number"
                min="1"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-days">Duration (Days)</label>
              <input
                id="pkg-days"
                className="input"
                type="number"
                min="1"
                max="90"
                required
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-seats">Seat Limit</label>
              <input
                id="pkg-seats"
                className="input"
                type="number"
                min={initialPackage?.seatsBooked || 1}
                required
                value={seatLimit}
                onChange={(e) => setSeatLimit(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-status">Status</label>
              <select
                id="pkg-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 2fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="pkg-start">Start Date</label>
              <input
                id="pkg-start"
                className="input"
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-end">End Date</label>
              <input
                id="pkg-end"
                className="input"
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-img">Cover Image URL</label>
              <input
                id="pkg-img"
                className="input"
                placeholder="https://images.unsplash.com/..."
                value={coverImage}
                onChange={(e) => setCoverImage(e.target.value)}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="pkg-summary">Short Summary (for search cards)</label>
            <input
              id="pkg-summary"
              className="input"
              required
              maxLength={300}
              placeholder="One-sentence hook describing the experience..."
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>

          <div className="field">
            <label htmlFor="pkg-desc">Full Description</label>
            <textarea
              id="pkg-desc"
              className="textarea"
              rows={3}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="pkg-hl">Highlights (1 per line)</label>
              <textarea
                id="pkg-hl"
                className="textarea"
                rows={3}
                placeholder="Sunrise temple tour&#10;Tea tasting"
                value={highlightsText}
                onChange={(e) => setHighlightsText(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-inc">Inclusions (1 per line)</label>
              <textarea
                id="pkg-inc"
                className="textarea"
                rows={3}
                placeholder="Boutique stays&#10;Daily breakfast"
                value={inclusionsText}
                onChange={(e) => setInclusionsText(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pkg-exc">Exclusions (1 per line)</label>
              <textarea
                id="pkg-exc"
                className="textarea"
                rows={3}
                placeholder="International flights&#10;Travel insurance"
                value={exclusionsText}
                onChange={(e) => setExclusionsText(e.target.value)}
              />
            </div>
          </div>

          {/* Dynamic Day-by-Day Itinerary Builder */}
          <div
            style={{
              border: '1px solid var(--border)',
              borderRadius: 14,
              padding: 16,
              background: 'var(--bg)',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <h3 style={{ fontSize: '1.1rem' }}>Itinerary Builder ({itinerary.length} Days)</h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={addDay}>
                <Plus size={14} /> Add Day
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {itinerary.map((day, idx) => (
                <div
                  key={idx}
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 12,
                    padding: 12,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="day-badge" style={{ marginBottom: 0 }}>
                      Day {idx + 1}
                    </span>
                    {itinerary.length > 1 && (
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => removeDay(idx)}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr', gap: 8 }}>
                    <input
                      className="input"
                      required
                      placeholder="Day title (e.g. Arrival & City Walk)"
                      value={day.title}
                      onChange={(e) => updateDay(idx, 'title', e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Meals (e.g. Breakfast & Dinner)"
                      value={day.meals}
                      onChange={(e) => updateDay(idx, 'meals', e.target.value)}
                    />
                    <input
                      className="input"
                      placeholder="Accommodation"
                      value={day.accommodation}
                      onChange={(e) => updateDay(idx, 'accommodation', e.target.value)}
                    />
                  </div>

                  <textarea
                    className="textarea"
                    rows={2}
                    required
                    placeholder="Day description..."
                    value={day.description}
                    onChange={(e) => updateDay(idx, 'description', e.target.value)}
                  />

                  <input
                    className="input"
                    placeholder="Activities (comma-separated, e.g. Bamboo walk, Tea ceremony)"
                    value={day.activitiesText}
                    onChange={(e) => updateDay(idx, 'activitiesText', e.target.value)}
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-accent" disabled={busy}>
              {busy
                ? 'Saving Package...'
                : isEditing
                ? 'Save Changes'
                : 'Publish Tour Package'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
