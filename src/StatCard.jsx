import React from 'react';

export const StatCard = ({ title, value }) => (
  <div className="bg-gray-50 p-6 rounded-2xl border border-gray-100">
    <p className="text-sm font-medium text-gray-500">{title}</p>
    <div className="flex items-baseline gap-2 mt-2">
      <h3 className="text-3xl font-bold text-gray-800">{value}</h3>
    </div>
  </div>
);