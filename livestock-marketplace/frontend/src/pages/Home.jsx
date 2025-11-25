// frontend/src/pages/Home.jsx
import React, { useState } from 'react';
import { authAPI, setAuthToken, setUser } from '../services/api';
import '../styles/main.css';

const Home = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [userType, setUserType] = useState('buyer');
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone_number: '',
    cnic: '',
    address: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    setError('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      let response;
      if (userType === 'buyer') {
        response = await authAPI.loginBuyer(formData.email, formData.password);
      } else {
        response = await authAPI.loginSeller(formData.email, formData.password);
      }

      setAuthToken(response.token);
      setUser(response.user);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const registrationData = {
        full_name: formData.full_name,
        email: formData.email,
        password: formData.password,
        phone_number: formData.phone_number,
        address: formData.address,
      };

      if (userType === 'seller') {
        registrationData.cnic = formData.cnic;
      }

      let response;
      if (userType === 'buyer') {
        response = await authAPI.registerBuyer(registrationData);
      } else {
        response = await authAPI.registerSeller(registrationData);
      }

      setAuthToken(response.token);
      setUser(response.user);
      window.location.href = '/dashboard';
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>🐄 Livestock Marketplace</h1>
        
        <div className="auth-toggle">
          <button
            className