import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AgentPanel() {
  const { role } = useAuth();

  if (role !== 'agent') {
    return <Navigate to="/my-parcels" replace />;
  }

  return (
    <section className="page-container">
      <div className="page-header">
        <div>
          <h1>Agent Panel</h1>
          <p className="page-subtitle">
            Protected delivery agent workspace for updating parcel delivery stages.
          </p>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Status Update Interface</h2>
        <p className="card-subtitle">
          Status-update interface placeholder. Delivery status transitions are enforced
          sequentially via <code>PATCH /api/v1/parcels/:id/status</code>:
        </p>
        <div className="estimate-banner">
          <span>booked → in-transit → out-for-delivery → delivered</span>
          <small>
            Hub operational status can be updated via <code>PATCH /api/v1/hubs/:id</code>.
          </small>
        </div>
      </div>
    </section>
  );
}
