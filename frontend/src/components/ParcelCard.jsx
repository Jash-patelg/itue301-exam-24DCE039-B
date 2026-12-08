const STATUS_COLOUR_MAP = {
  booked: 'badge-blue',
  'in-transit': 'badge-orange',
  'out-for-delivery': 'badge-purple',
  delivered: 'badge-green',
  cancelled: 'badge-grey'
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel
}) {
  const statusClass = STATUS_COLOUR_MAP[status] || 'badge-grey';
  const isExpress = serviceType === 'express';
  const isBooked = status === 'booked';

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="parcel-label">Tracking ID</span>
          <h3 className="parcel-tracking-id">{trackingId}</h3>
        </div>
        <div className="parcel-badges">
          {isExpress && <span className="express-badge">EXPRESS</span>}
          <span className={`status-badge ${statusClass}`}>{status}</span>
        </div>
      </div>

      <dl className="parcel-details">
        <div className="parcel-detail-item">
          <dt>Destination City</dt>
          <dd>{destinationCity}</dd>
        </div>
        <div className="parcel-detail-item">
          <dt>Weight</dt>
          <dd className="tabular-nums">{weightKg} kg</dd>
        </div>
        <div className="parcel-detail-item">
          <dt>Service Type</dt>
          <dd className="capitalize">{serviceType}</dd>
        </div>
        <div className="parcel-detail-item">
          <dt>Charge</dt>
          <dd className="parcel-charge">₹{charge}</dd>
        </div>
      </dl>

      {isBooked && typeof onCancel === 'function' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn btn-danger-outline btn-sm"
            onClick={() => onCancel(trackingId)}
          >
            Cancel Parcel
          </button>
        </div>
      )}
    </article>
  );
}
