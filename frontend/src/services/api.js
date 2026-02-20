import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

export const planTrip = async (tripData) => {
  try {
    const response = await api.post('/trip-planner/', tripData);
    return response.data;
  } catch (error) {
    console.error('Trip planning error:', error);
    throw error;
  }
};

export default api;
