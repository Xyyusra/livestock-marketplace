// frontend/src/services/api.js

import axios from 'axios';

const API = axios.create({
    // Make sure this matches your Flask port (default is 5000)
    baseURL: 'http://127.0.0.1:5000/api', 
    headers: {
        'Content-Type': 'application/json',
    },
});

const apiService = {
    post: (url, data) => API.post(url, data),
};

export default apiService;