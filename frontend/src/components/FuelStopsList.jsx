import './FuelStopsList.css';

const FuelStopsList = ({ fuelStops }) => {
  if (!fuelStops || fuelStops.length === 0) {
    return (
      <div className="fuel-stops-list empty">
        <p>No fuel stops required</p>
      </div>
    );
  }

  return (
    <div className="fuel-stops-list">
      <h4>Fuel Stops ({fuelStops.length})</h4>
      <ul className="stops-list">
        {fuelStops.map((stop, index) => (
          <li key={index} className="fuel-stop-item">
            <div className="stop-number">{index + 1}</div>
            <div className="stop-details">
              <div className="stop-name">Fuel Stop - Day {stop.day}</div>
              <div className="stop-location">
                {stop.location || 'Along route'}
              </div>
              <div className="stop-info">
                <span>{stop.miles_from_start?.toLocaleString()} miles from start</span>
                <span>Est. time: {stop.estimated_time}</span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default FuelStopsList;
