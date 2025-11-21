import React from 'react';

const PresentingBanner = ({ presenterName }) => {
  return (
    <div className="bg-bg-card border-b border-gray-700 px-8 py-3">
      <div className="flex items-center gap-3">
        <img
          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(presenterName)}&background=random`}
          alt="Presenter"
          className="w-8 h-8 rounded-full"
        />
        <span className="text-white font-medium">{presenterName} is presenting</span>
      </div>
    </div>
  );
};

export default PresentingBanner;