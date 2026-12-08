import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import ParcelCard from '../components/ParcelCard';
import { useAuth } from '../context/AuthContext';
import { cancelParcel, fetchMyParcels } from '../services/api';

const STATUS_FILTERS = [
  'All',
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled'
];

export default function MyParcelsPage() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [actionFeedback, setActionFeedback] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadMyParcels() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchMyParcels(token);
        if (!isMounted) return;
        setParcels(Array.isArray(data.parcels) ? data.parcels : []);
      } catch (err) {
        if (!isMounted) return;
        if (err.status === 401) {
          logout();
          navigate('/', { replace: true });
          return;
        }
        setError('Unable to load your parcels. Please try again.');
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadMyParcels();
    return () => {
      isMounted = false;
    };
  }, [token, logout, navigate]);

  async function handleCancelParcel(trackingId) {
    setActionFeedback('');
    const targetParcel = parcels.find((item) => item.trackingId === trackingId);
    if (!targetParcel) {
      return;
    }

    try {
      const response = await cancelParcel(targetParcel._id, token);
      const updatedParcel = response.parcel;
      setParcels((prev) =>
        prev.map((item) => (item._id === updatedParcel._id ? updatedParcel : item))
      );
      setActionFeedback(`Parcel ${updatedParcel.trackingId} has been cancelled.`);
    } catch (err) {
      if (err.status === 401) {
        logout();
        navigate('/', { replace: true });
        return;
      }
      setError(err.message || 'Failed to cancel parcel.');
    }
  }

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter);

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>My Parcels</h1>
          <p className="page-subtitle">
            Track your active courier bookings, filter by delivery stage, or cancel booked parcels.
          </p>
        </div>
        <Link to="/book" className="btn btn-primary">
          + Book New Parcel
        </Link>
      </div>

      <div className="toolbar-card">
        <div className="filter-bar">
          <label htmlFor="status-filter" className="filter-label">
            Filter by status:
          </label>
          <select
            id="status-filter"
            className="filter-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            {STATUS_FILTERS.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
        {!loading && !error && (
          <span className="parcel-count-summary">
            Showing {filteredParcels.length} of {parcels.length} parcel
            {parcels.length === 1 ? '' : 's'}
          </span>
        )}
      </div>

      {actionFeedback && (
        <div className="alert alert-success" role="status">
          {actionFeedback}
        </div>
      )}

      {loading && (
        <div className="card state-card" role="status">
          <div className="spinner" aria-hidden="true" />
          <p>Loading your parcels...</p>
        </div>
      )}

      {!loading && error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {!loading && !error && filteredParcels.length === 0 && (
        <div className="card state-card">
          <h3>No parcels found</h3>
          <p>
            {statusFilter === 'All'
              ? 'You have not booked any parcels yet.'
              : `No parcels currently match the "${statusFilter}" status.`}
          </p>
          <Link to="/book" className="btn btn-primary btn-sm">
            Book a Parcel
          </Link>
        </div>
      )}

      {!loading && !error && filteredParcels.length > 0 && (
        <div className="parcels-grid">
          {filteredParcels.map((parcel) => (
            <ParcelCard
              key={parcel._id}
              trackingId={parcel.trackingId}
              destinationCity={parcel.destinationCity}
              weightKg={parcel.weightKg}
              serviceType={parcel.serviceType}
              status={parcel.status}
              charge={parcel.charge}
              onCancel={handleCancelParcel}
            />
          ))}
        </div>
      )}
    </section>
  );
}
