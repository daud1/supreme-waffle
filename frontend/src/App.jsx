import { useState } from 'react';
import TripInputForm from './components/TripInputForm';
import RouteMap from './components/RouteMap';
import ResultsPanel from './components/ResultsPanel';
import { planTrip } from './services/api';
import './App.css';

function App() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [tripData, setTripData] = useState(null);

  const handleSubmit = async (formData) => {
    setIsLoading(true);
    setError(null);
    
    try {
      const apiData = {
        current_location: formData.current_location,
        pickup_location: formData.pickup_location,
        dropoff_location: formData.dropoff_location,
        cycle_used_hours: formData.cycle_used_hours,
      };
      
      const response = await planTrip(apiData);
      setTripData(response);
    } catch (err) {
      console.error('Error planning trip:', err);
      setError(err.response?.data?.message || err.message || 'Failed to plan trip. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const getStartLocation = () => {
    if (!tripData?.map_data?.features) return null;
    
    const startFeature = tripData.map_data.features.find(
      (f) => f.properties?.type === 'start'
    );
    
    if (startFeature?.geometry?.coordinates) {
      return {
        lat: startFeature.geometry.coordinates[1],
        lon: startFeature.geometry.coordinates[0],
        name: startFeature.properties?.name || 'Start'
      };
    }
    
    return null;
  };

  const getEndLocation = () => {
    if (!tripData?.map_data?.features) return null;
    
    const endFeature = tripData.map_data.features.find(
      (f) => f.properties?.type === 'end'
    );
    
    if (endFeature?.geometry?.coordinates) {
      return {
        lat: endFeature.geometry.coordinates[1],
        lon: endFeature.geometry.coordinates[0],
        name: endFeature.properties?.name || 'End'
      };
    }
    
    return null;
  };

  return (
    <div className="app">
      <header className="app-header">
        <h1>RoutePlanner</h1>
        <p>Plan your trip with optimal fuel stops and ELD compliance</p>
      </header>
      
      <main className="app-main">
        <div className="sidebar">
          <TripInputForm onSubmit={handleSubmit} isLoading={isLoading} />
          
          {error && (
            <div className="error-message">
              {error}
            </div>
          )}
          
          {tripData && (
            <ResultsPanel tripData={tripData} />
          )}
        </div>
        
        <div className="map-container">
          <RouteMap 
            mapData={tripData?.map_data}
            fuelStops={tripData?.fuel_stops}
            restBreaks={tripData?.rest_breaks}
            startLocation={getStartLocation()}
            endLocation={getEndLocation()}
          />
        </div>
      </main>
    </div>
  );
}

export default App;
