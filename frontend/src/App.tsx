import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Meeting from './pages/Meeting';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-bg-darker">
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/meeting/:roomId" element={<Meeting />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;