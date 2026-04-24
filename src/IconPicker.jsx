import React, { useState } from 'react';
import * as icons from 'lucide-react';

// A curated list of icons relevant to the business
const iconNames = [
  'Scissors', 'Shirt', 'ShoppingBag', 'Tag', 'Palette', 'Paintbrush', 
  'Gem', 'Sparkles', 'Star', 'Heart', 'Sun', 'Moon', 'Cloud', 'Wind',
  'Droplets', 'Feather', 'Flower', 'Leaf', 'Flame', 'Trophy', 'Award',
  'Shield', 'Key', 'Lock', 'Wand', 'Rocket', 'Anchor', 'Gift', 'Briefcase',
  'Book', 'Bookmark', 'PenTool', 'Brush', 'Layers', 'LayoutGrid', 'Package',
  'Zap', 'ShieldCheck', 'Crown', 'Diamond'
];

export const IconPicker = ({ value, onChange }) => {
  const [isOpen, setIsOpen] = useState(false);

  const SelectedIcon = value && icons[value] ? icons[value] : icons.Package;

  const handleSelect = (iconName) => {
    onChange(iconName);
    setIsOpen(false);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-2 border rounded-lg flex items-center justify-between bg-white"
      >
        <span className="flex items-center gap-2">
          <SelectedIcon size={18} />
          {value || 'Seleccionar...'}
        </span>
        <icons.ChevronDown size={16} className={`transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-20 w-full mt-1 bg-white border rounded-lg shadow-lg max-h-48 overflow-y-auto">
          <div className="grid grid-cols-6 gap-1 p-2">
            {iconNames.map(name => {
              const Icon = icons[name];
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => handleSelect(name)}
                  className={`p-2 rounded-lg flex items-center justify-center hover:bg-gray-100 ${value === name ? 'bg-brand-primary/10' : ''}`}
                  title={name}
                >
                  <Icon size={20} />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};