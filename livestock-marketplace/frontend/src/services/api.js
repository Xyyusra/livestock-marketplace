// frontend/src/services/api.js

import axios from 'axios';

const API = axios.create({
    // Make sure this matches your Flask port
    baseURL: 'http://127.0.0.1:5000/api', 
    headers: {
        'Content-Type': 'application/json',
    },
});

const apiService = {
    // We explicitly define both GET and POST now
    post: (url, data, config) => API.post(url, data, config),
    get: (url, config) => API.get(url, config),
};

export default apiService;