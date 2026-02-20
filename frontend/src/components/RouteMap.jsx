import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './RouteMap.css';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const createTruckIcon = () => {
  return L.divIcon({
    className: 'custom-truck-marker',
    html: '<div class="truck-marker">🚛</div>',
    iconSize: [32, 32],
    iconAnchor: [16, 32],
    popupAnchor: [0, -32],
  });
};

const createFuelIcon = () => {
  return L.divIcon({
    className: 'custom-fuel-marker',
    html: '<div class="fuel-marker">⛽</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

const createRestIcon = () => {
  return L.divIcon({
    className: 'custom-rest-marker',
    html: '<div class="rest-marker">🛏️</div>',
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

const MapBoundsUpdater = ({ bounds }) => {
  const map = useMap();
  
  useEffect(() => {
    if (bounds && bounds.length >= 2) {
      try {
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 10 });
      } catch (e) {
        console.log('Could not fit bounds:', e);
      }
    }
  }, [bounds, map]);
  
  return null;
};

const RouteMap = ({ 
  mapData, 
  fuelStops = [], 
  restBreaks = [],
  startLocation = null, 
  endLocation = null 
}) => {
  const mapRef = useRef(null);
  
  const getRouteCoordinates = () => {
    if (!mapData || !mapData.features) return [];
    
    const routeFeature = mapData.features.find(
      (f) => f.geometry && f.geometry.type === 'LineString'
    );
    
    if (routeFeature && routeFeature.geometry.coordinates) {
      return routeFeature.geometry.coordinates.map((coord) => {
        if (coord[0] > 90 || coord[0] < -90) {
          return [coord[1], coord[0]];
        }
        return coord;
      });
    }
    
    return [];
  };

  const getMarkerPositions = () => {
    const positions = [];
    
    if (startLocation) {
      positions.push({
        position: [startLocation.lat, startLocation.lon],
        type: 'start',
        icon: createTruckIcon(),
        popup: 'Start: ' + (startLocation.name || 'Current Location'),
      });
    }
    
    fuelStops.forEach((stop, index) => {
      if (stop.latitude && stop.longitude) {
        positions.push({
          position: [stop.latitude, stop.longitude],
          type: 'fuel',
          icon: createFuelIcon(),
          popup: `Fuel Stop ${index + 1}: ${stop.truckstop_name || 'Unknown'}<br/>Price: $${stop.retail_price}/gal<br/>Gallons: ${stop.gallons_bought}`,
        });
      }
    });
    
    restBreaks.forEach((rest, index) => {
      if (rest.latitude && rest.longitude) {
        positions.push({
          position: [rest.latitude, rest.longitude],
          type: 'rest',
          icon: createRestIcon(),
          popup: `Rest Stop ${index + 1}<br/>Duration: ${rest.duration_hours} hours`,
        });
      }
    });
    
    if (endLocation) {
      positions.push({
        position: [endLocation.lat, endLocation.lon],
        type: 'end',
        icon: createTruckIcon(),
        popup: 'End: ' + (endLocation.name || 'Destination'),
      });
    }
    
    return positions;
  };

  const routeCoords = getRouteCoordinates();
  const markers = getMarkerPositions();
  
  const calculateBounds = () => {
    const allCoords = [
      ...routeCoords,
      ...markers.map((m) => m.position),
    ];
    
    if (allCoords.length === 0) return [[39.8283, -98.5795]];
    if (allCoords.length === 1) return [allCoords[0], allCoords[0]];
    
    const lats = allCoords.map(c => c[0]);
    const lons = allCoords.map(c => c[1]);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLon = Math.min(...lons);
    const maxLon = Math.max(...lons);
    
    return [[minLat, minLon], [maxLat, maxLon]];
  };

  const center = markers.length > 0 
    ? markers[0].position 
    : routeCoords.length > 0
    ? routeCoords[Math.floor(routeCoords.length / 2)]
    : [39.8283, -98.5795];

  return (
    <div className="route-map">
      <MapContainer
        center={center}
        zoom={5}
        style={{ height: '100%', width: '100%' }}
        ref={mapRef}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        
        <MapBoundsUpdater bounds={calculateBounds()} />
        
        {routeCoords.length > 0 && (
          <Polyline
            positions={routeCoords}
            color="#4a90d9"
            weight={4}
            opacity={0.8}
          />
        )}
        
        {markers.map((marker, index) => (
          <Marker
            key={index}
            position={marker.position}
            icon={marker.icon}
          >
            <Popup>
              <div dangerouslySetInnerHTML={{ __html: marker.popup }} />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      
      {!mapData && markers.length === 0 && (
        <div className="map-placeholder">
          <p>Enter trip details and click "Plan Trip" to see the route</p>
        </div>
      )}
    </div>
  );
};

export default RouteMap;
