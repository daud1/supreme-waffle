import './RestBreaksList.css';

const RestBreaksList = ({ restBreaks }) => {
  if (!restBreaks || restBreaks.length === 0) {
    return (
      <div className="rest-breaks-list empty">
        <p>No rest breaks required</p>
      </div>
    );
  }

  return (
    <div className="rest-breaks-list">
      <h4>Rest Breaks ({restBreaks.length})</h4>
      <ul className="breaks-list">
        {restBreaks.map((rest, index) => (
          <li key={index} className="rest-break-item">
            <div className="break-number">{index + 1}</div>
            <div className="break-details">
              <div className="break-info">
                <span className="break-duration">{rest.duration_hours} hours</span>
                {rest.break_type && (
                  <span className="break-type">{rest.break_type}</span>
                )}
              </div>
              {rest.location && (
                <div className="break-location">{rest.location}</div>
              )}
              {rest.start_time && (
                <div className="break-time">
                  Starts at: {rest.start_time}
                </div>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default RestBreaksList;
