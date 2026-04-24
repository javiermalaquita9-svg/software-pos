import React from 'react';

export const RankingItem = ({ label, total, max }) => (
  <div className="mb-4">
    <div className="flex justify-between text-sm mb-1">
      <span className="font-medium text-gray-700">{label}</span>
      <span className="text-gray-500">{total}</span>
    </div>
    <div className="w-full bg-gray-100 rounded-full h-2">
      <div 
        className="bg-brand-primary h-2 rounded-full transition-all duration-500" 
        style={{ width: `${(total / max) * 100}%` }}
      />
    </div>
  </div>
);