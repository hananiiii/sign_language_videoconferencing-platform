import React from 'react';
import { Link } from 'react-router-dom';

const Navbar = () => {
  return (
    <nav className="bg-bg-dark border-b border-gray-700 px-8 py-4 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M6 4L12 10L6 16" stroke="white" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <span className="text-xl font-semibold text-white">OpenSign</span>
        </Link>

        {/* Navigation Links */}
        <div className="hidden md:flex gap-8">
          <a href="#home" className="text-gray-400 hover:text-primary transition">Home</a>
          <a href="#about" className="text-gray-400 hover:text-primary transition">About Us</a>
          <a href="#offers" className="text-gray-400 hover:text-primary transition">Offers</a>
          <a href="#contact" className="text-gray-400 hover:text-primary transition">Contact</a>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-4">
          <button className="px-6 py-2 border border-gray-600 rounded-lg text-white hover:bg-bg-card transition">
            Sign in
          </button>
          <button className="px-6 py-2 bg-primary rounded-lg text-white hover:bg-blue-600 transition">
            Sign up
          </button>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;