import React, { useState, useMemo } from 'react';
import { Users, Scissors, ChevronDown, ChevronUp, Share2, LayoutDashboard, Activity, Calendar } from 'lucide-react';
import { RankingItem } from './RankingItem';

// Componente para una tarjeta de indicador
const StatCard = ({ icon, title, value, color }) => (
  <div className="bg-white p-6 rounded-2xl border shadow-sm flex items-center gap-4">
    <div className={`w-14 h-14 rounded-full flex items-center justify-center ${color}`}>
      {icon}
    </div>
    <div>
      <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">{title}</p>
      <p className="text-3xl font-black text-gray-800">{value}</p>
    </div>
  </div>
);

// Componente para la gráfica de barras simple
const BarChart = ({ data, maxVal }) => (
  <div className="h-48 flex items-end justify-between gap-1 pt-4">
    {data.map((val, index) => (
      <div key={index} className="flex-1 flex flex-col items-center gap-1 group relative">
        <div className="w-full h-full flex items-end justify-center">
          <div 
            className="w-full bg-brand-primary/20 group-hover:bg-brand-primary rounded-t-md transition-all relative"
            style={{ height: `${maxVal > 0 ? (val / maxVal) * 100 : 0}%`, minHeight: val > 0 ? '4px' : '0' }}
          >
            {val > 0 && (
              <span className="absolute -top-8 left-1/2 -translate-x-1/2 bg-gray-800 text-white text-[10px] py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10 pointer-events-none">
                {val} serv.
              </span>
            )}
          </div>
        </div>
        <span className="text-[10px] font-bold text-gray-400">{String(index + 9).padStart(2, '0')}:00</span>
      </div>
    ))}
  </div>
);

export const Dashboard = ({ salesHistory = [], workOrders = [] }) => {
  const [globalFilter, setGlobalFilter] = useState('today'); // 'today', 'week', 'month', 'custom'
  const [customDate, setCustomDate] = useState('');

  const [showAllTopServices, setShowAllTopServices] = useState(false);

  // --- CÁLCULOS DE DATOS MEMOIZADOS ---

  const filteredSales = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    return salesHistory.filter(sale => {
      const saleDate = new Date(sale.date);
      
      if (globalFilter === 'today') return saleDate >= startOfToday;
      
      if (globalFilter === 'week') {
        const oneWeekAgo = new Date(startOfToday);
        oneWeekAgo.setDate(startOfToday.getDate() - 7);
        return saleDate >= oneWeekAgo;
      }
      
      if (globalFilter === 'month') {
        const oneMonthAgo = new Date(startOfToday);
        oneMonthAgo.setMonth(startOfToday.getMonth() - 1);
        return saleDate >= oneMonthAgo;
      }
      
      if (globalFilter === 'custom' && customDate) {
        const specificDate = new Date(customDate + 'T00:00:00');
        const nextDay = new Date(specificDate);
        nextDay.setDate(specificDate.getDate() + 1);
        return saleDate >= specificDate && saleDate < nextDay;
      }
      
      return true;
    });
  }, [salesHistory, globalFilter, customDate]);

  const metrics = useMemo(() => {
    const servicesSold = filteredSales.length;
    const uniqueCustomers = new Set(filteredSales.map(sale => sale.customer.id)).size;
    // Ordenes activas no dependen del filtro de fecha histórico, siempre es el estado "actual" en tiempo real
    const activeOrders = workOrders.filter(o => o.status !== 'Entregada').length;
    return { servicesSold, uniqueCustomers, activeOrders };
  }, [filteredSales, workOrders]);

  const topServices = useMemo(() => {
    const counts = filteredSales.reduce((acc, sale) => {
      acc[sale.service.name] = (acc[sale.service.name] || 0) + 1;
      return acc;
    }, {});
    return Object.entries(counts)
      .sort(([, countA], [, countB]) => countB - countA)
      .map(([name, count]) => ({ name, count }));
  }, [filteredSales]);
  const maxServiceCount = topServices.length > 0 ? topServices[0].count : 1;

  const contactMethodRanking = useMemo(() => {
    const processedOrders = new Set();
    const counts = filteredSales.reduce((acc, sale) => {
        const uniqueId = sale.orderId || sale.id; // Usamos el ID del comprobante
        
        if (!processedOrders.has(uniqueId)) {
            processedOrders.add(uniqueId);
            const method = sale.customer?.contactMethod || 'No especificado';
            acc[method] = (acc[method] || 0) + 1;
        }
        return acc;
    }, {});
    return Object.entries(counts)
        .sort(([, countA], [, countB]) => countB - countA)
        .map(([name, count]) => ({ name, count }));
  }, [filteredSales]);
  const maxContactCount = contactMethodRanking.length > 0 ? contactMethodRanking[0].count : 1;

  const hourlyDemandData = useMemo(() => {
    const hourlyCounts = Array(24).fill(0);
    filteredSales.forEach(sale => {
      const hour = new Date(sale.date).getHours();
      hourlyCounts[hour]++;
    });
    return hourlyCounts.slice(9, 21); // 9:00 a 20:00
  }, [filteredSales]);
  const maxHourlyDemand = Math.max(...hourlyDemandData, 1); // Evitar división por cero

  const FilterBtn = ({ value, label }) => (
    <button
      onClick={() => { setGlobalFilter(value); if (value !== 'custom') setCustomDate(''); }}
      className={`px-4 py-2 text-sm font-bold rounded-xl transition-all whitespace-nowrap ${globalFilter === value ? 'bg-brand-primary text-white shadow-md' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-200'}`}
    >
      {label}
    </button>
  );

  return (
    <div className="p-6 space-y-6">
      {/* Cabecera y Filtro Global */}
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-brand-primary/10 rounded-xl text-brand-primary">
            <LayoutDashboard size={24} />
          </div>
          <div>
            <h3 className="font-bold text-gray-800 text-lg">Panel Operativo General</h3>
            <p className="text-sm text-gray-500">Métricas de rendimiento e interacción con clientes</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2 bg-gray-50 p-1.5 rounded-2xl border overflow-x-auto w-full md:w-auto">
          <FilterBtn value="today" label="Hoy" />
          <FilterBtn value="week" label="Últimos 7 Días" />
          <FilterBtn value="month" label="Últimos 30 Días" />
          <div className="flex items-center relative min-w-[140px]">
            <Calendar size={14} className="absolute left-3 text-gray-400 pointer-events-none" />
            <input 
              type="date" 
              value={customDate}
              onChange={(e) => { setCustomDate(e.target.value); setGlobalFilter('custom'); }}
              className={`w-full pl-9 pr-3 py-2 text-sm font-bold rounded-xl transition-all outline-none border cursor-pointer ${globalFilter === 'custom' ? 'bg-brand-primary text-white border-brand-primary shadow-md' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
              title="Seleccionar un día específico"
            />
          </div>
        </div>
      </div>

      {/* Tarjetas de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <StatCard 
            icon={<Activity size={24} className="text-brand-secondary"/>} 
            title="Servicios Realizados" 
            value={metrics.servicesSold}
            color="bg-brand-secondary/20"
          />
          <StatCard 
            icon={<Users size={24} className="text-brand-accent"/>} 
            title="Clientes Atendidos" 
            value={metrics.uniqueCustomers}
            color="bg-brand-accent/20"
          />
          <StatCard 
            icon={<Scissors size={24} className="text-blue-500"/>} 
            title="Órdenes Activas en Taller" 
            value={metrics.activeOrders}
            color="bg-blue-100"
          />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="flex flex-col gap-6">
          {/* Ranking Top Servicios */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800">Ranking Top Servicios</h3>
            </div>
            {topServices.length > 0 ? (
              <div className="flex-1 overflow-y-auto pr-2 max-h-[300px]">
                {topServices.slice(0, showAllTopServices ? undefined : 6).map((service, index) => (
                  <RankingItem key={service.name} label={`${index + 1}. ${service.name}`} total={service.count} max={maxServiceCount} />
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-400 italic py-8">No hay datos de servicios para este periodo.</p>
            )}
            
            {topServices.length > 6 && (
               <button 
                 onClick={() => setShowAllTopServices(!showAllTopServices)}
                 className="w-full mt-4 text-gray-500 font-bold text-sm flex items-center justify-center gap-1 hover:bg-gray-50 p-3 border rounded-xl transition-colors"
               >
                 {showAllTopServices ? 'Mostrar Solo Principales' : `Ver Lista Completa (${topServices.length})`}
                 {showAllTopServices ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
               </button>
             )}
          </div>

          {/* Ranking Medio de Contacto */}
          <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Share2 size={16} /> Medio de Contacto</h3>
            </div>
            {contactMethodRanking.length > 0 ? (
               <div className="flex-1">
                 {contactMethodRanking.map((method) => (
                   <RankingItem key={method.name} label={method.name} total={method.count} max={maxContactCount} />
                 ))}
               </div>
             ) : (
               <p className="text-center text-gray-400 italic py-4">No hay datos de contacto para este periodo.</p>
             )}
          </div>
        </div>
        
        {/* Demanda Horaria */}
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-gray-800">Demanda Horaria</h3>
          </div>
          <p className="text-xs text-gray-400 mb-4">Volumen de actividad registrado por bloque horario (09:00 a 20:00).</p>
          <BarChart data={hourlyDemandData} maxVal={maxHourlyDemand} />
        </div>
      </div>
    </div>
  );
};