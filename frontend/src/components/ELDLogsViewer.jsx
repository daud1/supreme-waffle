import { useState } from 'react';
import './ELDLogsViewer.css';

const STATUS_COLORS = {
  driving: '#e53935',
  on_duty: '#fdd835',
  off_duty: '#43a047',
  sleeper_berth: '#1e88e5',
  driving_ym: '#d32f2f',
  on_duty_ym: '#fbc02d',
  off_duty_ym: '#388e3c',
  sleeper_berth_ym: '#1976d2',
};

const STATUS_LABELS = {
  driving: 'Driving',
  on_duty: 'On Duty',
  off_duty: 'Off Duty',
  sleeper_berth: 'Sleeper Berth',
  driving_ym: 'Driving',
  on_duty_ym: 'On Duty',
  off_duty_ym: 'Off Duty',
  sleeper_berth_ym: 'Sleeper Berth',
};

const formatDateFull = (dateStr) => {
  const date = new Date(dateStr);
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${days[date.getDay()]}, ${months[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
};

const formatDateShort = (dateStr) => {
  const date = new Date(dateStr);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

const ELDLogDay = ({ logDay }) => {
  const { date, entries } = logDay;
  
  const getEntriesWithPositions = () => {
    if (!entries || entries.length === 0) return [];
    
    const result = [];
    let currentX = 0;
    
    entries.forEach((entry, index) => {
      const [hours, minutes] = entry.time.split(':').map(Number);
      const startX = (hours * 60 + minutes) / (24 * 60) * 100;
      
      if (index < entries.length - 1) {
        const [nextHours, nextMinutes] = entries[index + 1].time.split(':').map(Number);
        const nextX = (nextHours * 60 + nextMinutes) / (24 * 60) * 100;
        const width = Math.max(nextX - startX, 0.5);
        
        result.push({
          status: entry.status,
          start: startX,
          width: width,
          location: entry.location,
          time: entry.time,
        });
      }
    });
    
    return result;
  };

  const positionedEntries = getEntriesWithPositions();

  return (
    <div className="eld-log-day">
      <div className="log-date">
        {date ? formatDateFull(date) : `Day ${logDay.day}`}
      </div>
      
      <div className="log-timeline">
        <div className="timeline-header">
          {Array.from({ length: 9 }, (_, i) => (
            <span key={i}>{i * 3}:00</span>
          ))}
        </div>
        
        <div className="timeline-track">
          {positionedEntries.map((entry, index) => (
            <div
              key={index}
              className={`timeline-segment status-${entry.status}`}
              style={{
                left: `${entry.start}%`,
                width: `${entry.width}%`,
                backgroundColor: STATUS_COLORS[entry.status] || '#999',
              }}
              title={`${entry.time} - ${STATUS_LABELS[entry.status] || entry.status}${entry.location ? ' @ ' + entry.location : ''}`}
            />
          ))}
        </div>
        
        <div className="timeline-legend">
          {Object.entries(STATUS_LABELS).slice(0, 4).map(([key, label]) => (
            <div key={key} className="legend-item">
              <span 
                className="legend-color" 
                style={{ backgroundColor: STATUS_COLORS[key] }}
              />
              <span className="legend-label">{label}</span>
            </div>
          ))}
        </div>
      </div>
      
      <div className="log-entries">
        <table>
          <thead>
            <tr>
              <th>Time</th>
              <th>Status</th>
              <th>Location</th>
            </tr>
          </thead>
          <tbody>
            {entries && entries.map((entry, index) => (
              <tr key={index}>
                <td>{entry.time}</td>
                <td>
                  <span 
                    className="status-badge"
                    style={{ backgroundColor: STATUS_COLORS[entry.status] || '#999' }}
                  >
                    {STATUS_LABELS[entry.status] || entry.status}
                  </span>
                </td>
                <td>{entry.location || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const ELDLogsViewer = ({ eldLogs }) => {
  const [activeDay, setActiveDay] = useState(0);

  if (!eldLogs || eldLogs.length === 0) {
    return (
      <div className="eld-logs-viewer empty">
        <p>No ELD logs available</p>
      </div>
    );
  }

  return (
    <div className="eld-logs-viewer">
      <h4>ELD Daily Logs</h4>
      
      <div className="day-tabs">
        {eldLogs.map((logDay, index) => (
          <button
            key={index}
            className={`day-tab ${activeDay === index ? 'active' : ''}`}
            onClick={() => setActiveDay(index)}
          >
            Day {logDay.day || index + 1}
            {logDay.date && <span className="tab-date">{formatDateShort(logDay.date)}</span>}
          </button>
        ))}
      </div>
      
      {eldLogs[activeDay] && (
        <ELDLogDay logDay={eldLogs[activeDay]} />
      )}
    </div>
  );
};

export default ELDLogsViewer;
