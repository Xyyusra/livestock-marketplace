// frontend/src/App.jsx

import React from 'react';
import Login from './pages/Login'; // Import the new Login page
import './styles/main.css'; // Import the main styles

function App() {
  return (
    <div className="App">
      {/* For now, we will only render the Login page for testing */}
      <Login /> 
      {/* Later, you'd use React Router here to navigate between pages */}
    </div>
  );
}

export default App;