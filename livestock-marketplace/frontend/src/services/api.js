// This file contains functions for making API calls to the backend, handling requests and responses.

import axios from 'axios';

const API_URL = 'http://localhost:5000/api'; // Update with your backend API URL

export const fetchListings = async () => {
    try {
        const response = await axios.get(`${API_URL}/listings`);
        return response.data;
    } catch (error) {
        console.error('Error fetching listings:', error);
        throw error;
    }
};

export const fetchListingById = async (id) => {
    try {
        const response = await axios.get(`${API_URL}/listings/${id}`);
        return response.data;
    } catch (error) {
        console.error(`Error fetching listing with id ${id}:`, error);
        throw error;
    }
};

export const createListing = async (listingData) => {
    try {
        const response = await axios.post(`${API_URL}/listings`, listingData);
        return response.data;
    } catch (error) {
        console.error('Error creating listing:', error);
        throw error;
    }
};

export const updateListing = async (id, listingData) => {
    try {
        const response = await axios.put(`${API_URL}/listings/${id}`, listingData);
        return response.data;
    } catch (error) {
        console.error(`Error updating listing with id ${id}:`, error);
        throw error;
    }
};

export const deleteListing = async (id) => {
    try {
        const response = await axios.delete(`${API_URL}/listings/${id}`);
        return response.data;
    } catch (error) {
        console.error(`Error deleting listing with id ${id}:`, error);
        throw error;
    }
};