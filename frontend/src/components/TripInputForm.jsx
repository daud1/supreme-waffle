import { useState, useCallback } from 'react';
import './TripInputForm.css';

const DEBOUNCE_DELAY = 300;

const useDebounce = (callback, delay) => {
  const [timeoutId, setTimeoutId] = useState(null);

  const debouncedCallback = useCallback(
    (...args) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      const newTimeoutId = setTimeout(() => {
        callback(...args);
      }, delay);
      setTimeoutId(newTimeoutId);
    },
    [callback, delay, timeoutId]
  );

  return debouncedCallback;
};

const fetchAddressSuggestions = async (query) => {
  if (!query || query.length < 3) return [];
  
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=us&limit=5`
    );
    const data = await response.json();
    return data.map((item) => ({
      displayName: item.display_name,
      lat: parseFloat(item.lat),
      lon: parseFloat(item.lon),
    }));
  } catch (error) {
    console.error('Geocoding error:', error);
    return [];
  }
};

const LocationInput = ({ label, value, onChange, suggestions, onSuggestionsChange, placeholder }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = async (e) => {
    const newValue = e.target.value;
    onChange(newValue);
    
    if (newValue.length >= 3) {
      setIsLoading(true);
      const results = await fetchAddressSuggestions(newValue);
      onSuggestionsChange(results);
      setIsLoading(false);
    } else {
      onSuggestionsChange([]);
    }
  };

  const handleSelectSuggestion = (suggestion) => {
    onChange(suggestion.displayName);
    onSuggestionsChange([]);
  };

  return (
    <div className="location-input">
      <label>{label}</label>
      <input
        type="text"
        value={value}
        onChange={handleInputChange}
        placeholder={placeholder}
        className={isLoading ? 'loading' : ''}
      />
      {suggestions.length > 0 && (
        <ul className="suggestions-list">
          {suggestions.map((suggestion, index) => (
            <li
              key={index}
              onClick={() => handleSelectSuggestion(suggestion)}
            >
              {suggestion.displayName}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

const TripInputForm = ({ onSubmit, isLoading }) => {
  const [formData, setFormData] = useState({
    currentLocation: '',
    pickupLocation: '',
    dropoffLocation: '',
    cycleUsedHours: '',
  });

  const [suggestions, setSuggestions] = useState({
    currentLocation: [],
    pickupLocation: [],
    dropoffLocation: [],
  });

  const [locationCoords, setLocationCoords] = useState({
    currentLocation: null,
    pickupLocation: null,
    dropoffLocation: null,
  });

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSuggestionsChange = (field, newSuggestions) => {
    setSuggestions((prev) => ({ ...prev, [field]: newSuggestions }));
  };

  const handleSelectSuggestion = (field, suggestion) => {
    setFormData((prev) => ({ ...prev, [field]: suggestion.displayName }));
    setLocationCoords((prev) => ({
      ...prev,
      [field]: { lat: suggestion.lat, lon: suggestion.lon },
    }));
    setSuggestions((prev) => ({ ...prev, [field]: [] }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!formData.currentLocation || !formData.pickupLocation || !formData.dropoffLocation) {
      alert('Please fill in all location fields');
      return;
    }

    onSubmit({
      current_location: formData.currentLocation,
      pickup_location: formData.pickupLocation,
      dropoff_location: formData.dropoffLocation,
      cycle_used_hours: parseFloat(formData.cycleUsedHours) || 0,
    });
  };

  const cycleHourOptions = Array.from({ length: 71 }, (_, i) => i);

  return (
    <form className="trip-input-form" onSubmit={handleSubmit}>
      <h2>Trip Details</h2>
      
      <LocationInput
        label="Current Location"
        value={formData.currentLocation}
        onChange={(value) => handleInputChange('currentLocation', value)}
        suggestions={suggestions.currentLocation}
        onSuggestionsChange={(sugs) => handleSuggestionsChange('currentLocation', sugs)}
        placeholder="Enter current location (e.g., New York, NY)"
      />
      
      <LocationInput
        label="Pickup Location"
        value={formData.pickupLocation}
        onChange={(value) => handleInputChange('pickupLocation', value)}
        suggestions={suggestions.pickupLocation}
        onSuggestionsChange={(sugs) => handleSuggestionsChange('pickupLocation', sugs)}
        placeholder="Enter pickup location"
      />
      
      <LocationInput
        label="Dropoff Location"
        value={formData.dropoffLocation}
        onChange={(value) => handleInputChange('dropoffLocation', value)}
        suggestions={suggestions.dropoffLocation}
        onSuggestionsChange={(sugs) => handleSuggestionsChange('dropoffLocation', sugs)}
        placeholder="Enter dropoff location"
      />

      <div className="form-group">
        <label htmlFor="cycleUsedHours">Current Cycle Used (hours)</label>
        <input
          type="number"
          id="cycleUsedHours"
          min="0"
          max="70"
          step="1"
          value={formData.cycleUsedHours}
          onChange={(e) => handleInputChange('cycleUsedHours', e.target.value)}
          placeholder="Enter hours already used in 70-hour cycle (0-70)"
        />
        <small className="help-text">FMCSA requires drivers to track hours within an 8-day, 70-hour cycle</small>
      </div>

      <button type="submit" disabled={isLoading}>
        {isLoading ? 'Calculating...' : 'Plan Trip'}
      </button>
    </form>
  );
};

export default TripInputForm;
