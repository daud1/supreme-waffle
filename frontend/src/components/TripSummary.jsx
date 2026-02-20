import './TripSummary.css';

const TripSummary = ({ tripSummary }) => {
  if (!tripSummary) return null;

  const { total_distance, total_driving_hours, estimated_days } = tripSummary;

  const formatDistance = (miles) => {
    return miles ? `${Math.round(miles).toLocaleString()} miles` : 'N/A';
  };

  const formatHours = (hours) => {
    if (!hours) return 'N/A';
    const h = Math.floor(hours);
    const m = Math.round((hours - h) * 60);
    return m > 0 ? `${h}h ${m}m` : `${h} hours`;
  };

  return (
    <div className="trip-summary">
      <h3>Trip Overview</h3>
      <div className="summary-grid">
        <div className="summary-item">
          <span className="summary-label">Total Distance</span>
          <span className="summary-value">{formatDistance(total_distance)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Driving Time</span>
          <span className="summary-value">{formatHours(total_driving_hours)}</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">Estimated Days</span>
          <span className="summary-value">{estimated_days || 'N/A'}</span>
        </div>
      </div>
    </div>
  );
};

export default TripSummary;
