import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost/instagram-manager/backend/api';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 180000,
});

export const getDashboard = () => api.get('/dashboard.php');

export const getProfiles = (params = {}) => api.get('/profiles.php', { params });

export const getProfile = (id) => api.get('/profiles.php', { params: { id } });

export const addProfile = (data) => api.post('/profiles.php', data);

export const deleteProfile = (id) => api.post('/delete-profile.php', { id });

export const getProfileDetails = (id) => api.get('/profile-details.php', { params: { id } });

export const fetchInstagramData = (username, profileId = null) =>
    api.post('/fetch-instagram.php', { username, profile_id: profileId });

export default api;