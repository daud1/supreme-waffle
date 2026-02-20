import TripSummary from './TripSummary';
import FuelStopsList from './FuelStopsList';
import RestBreaksList from './RestBreaksList';
import ELDLogsViewer from './ELDLogsViewer';
import './ResultsPanel.css';

const ResultsPanel = ({ tripData }) => {
  if (!tripData) return null;

  const { trip_summary, fuel_stops, rest_breaks, eld_logs, map_data } = tripData;

  return (
    <div className="results-panel">
      <TripSummary tripSummary={trip_summary} />
      
      <FuelStopsList fuelStops={fuel_stops} />
      
      <RestBreaksList restBreaks={rest_breaks} />
      
      <ELDLogsViewer eldLogs={eld_logs} />
    </div>
  );
};

export default ResultsPanel;
