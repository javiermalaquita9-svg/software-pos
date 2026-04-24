import React from 'react';
import { Home, BarChart2, Archive, Users, Scissors, Settings, Store, Tag, PieChart } from 'lucide-react';

const NavItem = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl transition-all text-sm font-bold whitespace-nowrap ${
      active ? 'bg-brand-primary text-white shadow-sm' : 'text-gray-500 hover:bg-gray-100 hover:text-gray-900'
    }`}
  >
    {icon}
    <span>{label}</span>
  </button>
);

const navItems = [
  { id: 'dashboard', label: 'Panel de Control', icon: <Home size={20} /> },
  { id: 'pos', label: 'Punto de Venta', icon: <Store size={20} /> },
  { id: 'taller', label: 'Taller', icon: <Tag size={20} /> },
  { id: 'caja', label: 'Gestión de Caja', icon: <Archive size={20} /> },
  { id: 'clientes', label: 'Clientes', icon: <Users size={20} /> },
  { id: 'servicios', label: 'Servicios', icon: <BarChart2 size={20} /> },
  { id: 'finanzas', label: 'Finanzas', icon: <PieChart size={20} /> },
  { id: 'configuracion', label: 'Configuración', icon: <Settings size={20} /> },
];

export const Sidebar = ({ activeTab, setActiveTab, businessInfo, hasPermission }) => {
  return (
    <nav className="w-full bg-white border-b border-gray-200 flex items-center justify-start lg:justify-center px-4 py-3 shrink-0 overflow-x-auto gap-2 z-10 relative">
      {navItems.filter(item => hasPermission(item.id)).map(item => <NavItem key={item.id} {...item} active={activeTab === item.id} onClick={() => setActiveTab(item.id)} />)}
    </nav>
  );
};