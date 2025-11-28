import axios from 'axios';

const API = axios.create({
    baseURL: 'http://127.0.0.1:5000/api', 
    headers: { 'Content-Type': 'application/json' },
}); 

const apiService = {
    post: (url, data, config) => API.post(url, data, config),
    get: (url, config) => API.get(url, config),
    delete: (url, config) => API.delete(url, config), // <--- ADD THIS
    put: (url, data, config) => API.put(url, data, config) // <--- ADD THIS FOR EDITING
};

export default apiService;