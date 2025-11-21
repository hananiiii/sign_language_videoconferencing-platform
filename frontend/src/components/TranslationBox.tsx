import React from 'react';

const TranslationBox = ({ translations }) => {
  const clearTranslations = () => {
    // This would be handled by parent component
    console.log('Clear translations');
  };

  return (
    <div className="bg-bg-card border-t border-gray-700 px-8 py-4 max-h-48 overflow-hidden">
      <div className="flex justify-between items-center mb-3">
        <span className="font-semibold text-primary">Live Translation</span>
        <button
          onClick={clearTranslations}
          className="px-3 py-1 text-sm border border-gray-600 rounded hover:bg-bg-dark transition"
        >
          Clear
        </button>
      </div>
      <div className="h-24 overflow-y-auto bg-bg-dark rounded-lg p-3">
        {translations.length === 0 ? (
          <p className="text-gray-500 italic text-center py-4">
            Sign language translations will appear here...
          </p>
        ) : (
          <div className="space-y-2">
            {translations.map((trans, idx) => (
              <div key={idx} className="p-2 bg-bg-darker rounded border-l-2 border-primary">
                <div className="flex justify-between items-start">
                  <span className="text-sm">{trans.text}</span>
                  <span className="text-xs text-gray-500 ml-2">
                    {new Date(trans.timestamp).toLocaleTimeString()}
                  </span>
                </div>
                <span className="text-xs text-gray-400">{trans.username}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TranslationBox;