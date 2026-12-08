import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { bookParcel, fetchHubs } from '../services/api';

export default function BookParcelPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedResult, setBookedResult] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function loadHubs() {
      setHubsLoading(true);
      try {
        const data = await fetchHubs();
        if (!isMounted) return;
        const hubList = Array.isArray(data.hubs) ? data.hubs : [];
        setHubs(hubList);
        const firstOperational = hubList.find((hub) => hub.isOperational);
        if (firstOperational) {
          setOriginHubId(firstOperational._id);
        } else if (hubList[0]) {
          setOriginHubId(hubList[0]._id);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || 'Failed to load origin hubs.');
        }
      } finally {
        if (isMounted) {
          setHubsLoading(false);
        }
      }
    }

    loadHubs();
    return () => {
      isMounted = false;
    };
  }, []);

  // Derived directly during render (not stored in separate state)
  const parsedWeight = Number(weightKg);
  const isValidWeight =
    weightKg !== '' && !Number.isNaN(parsedWeight) && Number.isFinite(parsedWeight) && parsedWeight > 0;
  const baseCharge = isValidWeight ? 50 + 20 * parsedWeight : 0;
  const estimatedCharge = isValidWeight
    ? Math.round(serviceType === 'express' ? baseCharge * 1.5 : baseCharge)
    : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBookedResult(null);

    if (!originHubId) {
      setError('Please select an origin hub.');
      return;
    }

    if (!destinationCity.trim()) {
      setError('Please enter a destination city.');
      return;
    }

    if (!isValidWeight || parsedWeight < 0.1 || parsedWeight > 30) {
      setError('Please enter a valid parcel weight between 0.1 and 30 kg.');
      return;
    }

    setSubmitting(true);
    try {
      const response = await bookParcel(
        {
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: parsedWeight,
          serviceType
        },
        token
      );

      setBookedResult(response.parcel);
      setDestinationCity('');
      setWeightKg('');
      setServiceType('standard');
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Unable to book parcel. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Book a Courier Parcel</h1>
          <p className="page-subtitle">
            Select an origin hub, enter shipment details, and receive an instant tracking ID.
          </p>
        </div>
        <Link to="/my-parcels" className="btn btn-secondary">
          View My Parcels
        </Link>
      </div>

      <div className="booking-grid">
        <div className="card">
          <h2 className="card-title">Shipment Details</h2>

          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}

          {bookedResult && (
            <div className="alert alert-success booking-success-card" role="status">
              <div>
                <strong>Parcel booked successfully!</strong>
                <p className="tracking-confirm">
                  Tracking ID: <code className="tracking-pill">{bookedResult.trackingId}</code> •
                  Final Charge: <strong className="tabular-nums">₹{bookedResult.charge}</strong>
                </p>
              </div>
              <Link to="/my-parcels" className="btn btn-sm btn-primary">
                Track Parcel
              </Link>
            </div>
          )}

          <form onSubmit={handleSubmit} className="form-stack">
            <div className="form-group">
              <label htmlFor="origin-hub">Origin Hub</label>
              <select
                id="origin-hub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                disabled={hubsLoading || hubs.length === 0}
                required
              >
                {hubsLoading && <option value="">Loading hubs...</option>}
                {!hubsLoading && hubs.length === 0 && <option value="">No hubs available</option>}
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '' : '[Non-Operational]'}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="destination-city">Destination City</label>
              <input
                id="destination-city"
                type="text"
                value={destinationCity}
                onChange={(e) => setDestinationCity(e.target.value)}
                placeholder="e.g., Hyderabad"
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="parcel-weight">Weight (kg)</label>
                <input
                  id="parcel-weight"
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  placeholder="0.1 to 30"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="service-type">Service Type</label>
                <select
                  id="service-type"
                  value={serviceType}
                  onChange={(e) => setServiceType(e.target.value)}
                >
                  <option value="standard">Standard</option>
                  <option value="express">Express</option>
                </select>
              </div>
            </div>

            <div className="estimate-banner" aria-live="polite">
              <div className="estimate-main">
                <span>Estimated charge: ₹{estimatedCharge}</span>
                <small>
                  {serviceType === 'express'
                    ? 'Express priority multiplier (1.5×) applied'
                    : 'Standard rate: ₹50 base + ₹20/kg'}
                </small>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block"
              disabled={submitting || hubsLoading}
            >
              {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
            </button>
          </form>
        </div>

        <aside className="card info-card">
          <h2 className="card-title">Available Hubs</h2>
          <p className="card-subtitle">
            Hub availability is cached for fast booking lookups. Only operational hubs accept new
            shipments.
          </p>
          {hubsLoading ? (
            <div className="loading-state">Loading hub network...</div>
          ) : (
            <ul className="hub-list">
              {hubs.map((hub) => (
                <li key={hub._id} className="hub-list-item">
                  <div>
                    <strong>{hub.name}</strong>
                    <span>
                      {hub.city} • {hub.pincode}
                    </span>
                  </div>
                  <span
                    className={`status-badge ${hub.isOperational ? 'badge-green' : 'badge-grey'}`}
                  >
                    {hub.isOperational ? 'Operational' : 'Offline'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </section>
  );
}
