import React, { useState, useMemo } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Target, Filter, Calendar, Calculator } from 'lucide-react';

const StatCard = ({ icon, title, value, color, textColor }) => (
  <div className="p-6 rounded-2xl border shadow-sm bg-white">
    <div className="flex items-center gap-4 mb-2">
      <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <p className="font-bold text-gray-500">{title}</p>
    </div>
    <p className={`text-3xl font-black ${textColor}`}>{value}</p>
  </div>
);

const TabButton = ({ icon, label, active, onClick }) => (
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

export const FinanzasView = ({ transactions = [], financeCategories }) => {
  const [activeTab, setActiveTab] = useState('calculadora');

  // --- Estado: Calculadora de Punto de Equilibrio ---
  const [costosFijos, setCostosFijos] = useState({
    'Arriendo de Local': 300000,
    'Servicios Básicos (Luz, Agua, Internet)': 50000,
    'Software / Suscripciones': 15000,
  });
  
  const [costosVariables, setCostosVariables] = useState({
    'Insumos Generales': 2000,
    'Comisiones de Pago': 500,
  });
  
  const [precioPromedio, setPrecioPromedio] = useState(15000);

  // --- Estado: Filtros de Tabla ---
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterMethod, setFilterMethod] = useState('all');

  // Helpers
  const handleNumberChange = (setter) => (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    setter(raw ? parseInt(raw, 10) : 0);
  };

  const handleCostoFijoChange = (key) => (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    const val = raw ? parseInt(raw, 10) : 0;
    setCostosFijos(prev => ({ ...prev, [key]: val }));
  };

  const handleCostoVariableChange = (key) => (e) => {
    const raw = e.target.value.replace(/\D/g, '');
    const val = raw ? parseInt(raw, 10) : 0;
    setCostosVariables(prev => ({ ...prev, [key]: val }));
  };

  // --- Cálculos: KPIs del Mes Actual ---
  const currentMonthTransactions = useMemo(() => {
    const now = new Date();
    return transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }, [transactions]);

  const ingresosMes = currentMonthTransactions.filter(t => t.type === 'ingreso').reduce((sum, t) => sum + t.amount, 0);
  const egresosMes = currentMonthTransactions.filter(t => t.type === 'egreso').reduce((sum, t) => sum + t.amount, 0);
  const utilidadNeta = ingresosMes - egresosMes;

  // --- Cálculos: Punto de Equilibrio ---
  const totalCostosFijos = financeCategories.costosFijos.reduce((acc, cat) => acc + (costosFijos[cat] || 0), 0);
  const totalCostoVariable = financeCategories.costosVariables.reduce((acc, cat) => acc + (costosVariables[cat] || 0), 0);
  const margenContribucion = precioPromedio - totalCostoVariable;
  const peCantidad = margenContribucion > 0 ? Math.ceil(totalCostosFijos / margenContribucion) : 0;
  const peIngresos = peCantidad * precioPromedio;
  
  const progreso = peIngresos > 0 ? Math.max(0, Math.min((utilidadNeta / peIngresos) * 100, 100)) : 0;
  const faltante = Math.max(peIngresos - utilidadNeta, 0);

  // --- Filtros: Tabla de Registros ---
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => {
      const tDate = new Date(t.date);
      tDate.setHours(0, 0, 0, 0);
      
      if (dateFrom && tDate < new Date(dateFrom + 'T00:00:00')) return false;
      if (dateTo && tDate > new Date(dateTo + 'T23:59:59')) return false;
      if (filterMethod !== 'all' && t.detail !== filterMethod) return false;

      if (activeTab === 'ingresos' && t.type !== 'ingreso') return false;
      if (activeTab === 'egresos' && t.type !== 'egreso') return false;
      
      return true;
    }).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [transactions, dateFrom, dateTo, filterMethod, activeTab]);

  // --- Totales Dinámicos para las Tablas Filtradas ---
  const totalesIngresosFiltrados = useMemo(() => {
    const ingresos = filteredTransactions.filter(t => t.type === 'ingreso');
    const bruto = ingresos.reduce((sum, t) => sum + t.amount, 0);
    const neto = Math.round(bruto / 1.19);
    const iva = bruto - neto;
    return { bruto, neto, iva };
  }, [filteredTransactions]);

  const metricasEgresos = useMemo(() => {
    const egresos = filteredTransactions.filter(t => t.type === 'egreso');
    const total = egresos.reduce((sum, t) => sum + t.amount, 0);
    const promedio = egresos.length > 0 ? Math.round(total / egresos.length) : 0;
    const mayor = egresos.length > 0 ? Math.max(...egresos.map(t => t.amount)) : 0;
    return { total, promedio, mayor, cantidad: egresos.length };
  }, [filteredTransactions]);

  const egresosPorCategoria = useMemo(() => {
    const egresos = filteredTransactions.filter(t => t.type === 'egreso');
    const agrupados = egresos.reduce((acc, t) => {
      const cat = t.description || 'Otros';
      acc[cat] = (acc[cat] || 0) + t.amount;
      return acc;
    }, {});
    return Object.entries(agrupados)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [filteredTransactions]);

  const maxEgresoCat = egresosPorCategoria.length > 0 ? Math.max(...egresosPorCategoria.map(c => c.amount)) : 1;

  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <div className="bg-white p-6 rounded-2xl border shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4">
        <div>
          <h3 className="font-bold text-gray-800 text-lg">Inteligencia Financiera</h3>
          <p className="text-sm text-gray-500">Gestión de punto de equilibrio, ingresos y egresos.</p>
        </div>
        <div className="flex bg-gray-50 p-1.5 rounded-xl border gap-1 overflow-x-auto">
          <TabButton icon={<Calculator size={16}/>} label="Punto de Equilibrio" active={activeTab === 'calculadora'} onClick={() => setActiveTab('calculadora')} />
          <TabButton icon={<TrendingUp size={16}/>} label="Ingresos" active={activeTab === 'ingresos'} onClick={() => setActiveTab('ingresos')} />
          <TabButton icon={<TrendingDown size={16}/>} label="Egresos" active={activeTab === 'egresos'} onClick={() => setActiveTab('egresos')} />
        </div>
      </div>

      {activeTab === 'calculadora' && (
        <div className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <div className="bg-gray-50 p-6 rounded-xl border mb-8">
            <div className="flex justify-between items-end mb-4">
              <div>
                <p className="text-sm font-bold text-gray-500 uppercase tracking-widest mb-1">Meta para no perder dinero</p>
                <h4 className="text-3xl font-black text-gray-800">${peIngresos.toLocaleString('es-CL')} <span className="text-lg text-gray-400 font-medium">({peCantidad} servicios)</span></h4>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-gray-500 mb-1">Avance Actual (Neto)</p>
                <h4 className="text-xl font-black text-brand-primary">${utilidadNeta.toLocaleString('es-CL')}</h4>
              </div>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden flex relative">
              <div className={`h-full transition-all duration-1000 ${progreso >= 100 ? 'bg-green-500' : 'bg-brand-primary'}`} style={{ width: `${progreso}%` }}></div>
            </div>
            <div className="flex justify-between mt-2 text-xs font-bold">
              <span className="text-gray-400">0%</span>
              <span className={progreso >= 100 ? 'text-green-600' : 'text-brand-primary'}>{progreso.toFixed(1)}% Alcanzado</span>
              <span className="text-gray-400">100%</span>
            </div>
            {faltante > 0 && <p className="text-center text-sm text-gray-500 mt-4">Faltan <span className="font-bold text-gray-800">${faltante.toLocaleString('es-CL')}</span> para alcanzar tu punto de equilibrio.</p>}
            {faltante === 0 && <p className="text-center text-sm text-green-600 font-bold mt-4">¡Felicidades! Has superado tu punto de equilibrio este mes.</p>}
          </div>

          <div className="flex items-center gap-2 mb-6 border-b pb-4">
            <Target className="text-brand-primary" size={24} />
            <h3 className="font-bold text-gray-800 text-lg">Calculadora de Punto de Equilibrio</h3>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="col-span-full">
              <h4 className="font-bold text-gray-700 text-sm uppercase tracking-widest mb-1">Costos Fijos (Pagas sí o sí cada mes)</h4>
              <p className="text-xs text-gray-500">Gastos ineludibles de tu negocio independientemente de si hay ventas o no.</p>
            </div>
            {financeCategories.costosFijos.map(cat => (
              <div key={cat}>
                <label className="text-sm font-bold text-gray-600 block mb-2">{cat}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                  <input type="text" value={(costosFijos[cat] || 0).toLocaleString('es-ES')} onChange={handleCostoFijoChange(cat)} className="w-full pl-8 p-3 border rounded-xl font-black text-gray-800" />
                </div>
              </div>
            ))}
            <div className="col-span-full">
              <div className="bg-red-50 p-3 rounded-xl border border-red-100 flex justify-between items-center h-[50px]">
                 <span className="text-xs font-bold text-red-600 uppercase">Total Costos Fijos:</span>
                 <span className="text-xl font-black text-red-600">${totalCostosFijos.toLocaleString('es-CL')}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8 border-t pt-6">
            <div className="col-span-full">
              <h4 className="font-bold text-gray-700 text-sm uppercase tracking-widest mb-1">Costos Variables (Solo ocurren al realizar un servicio)</h4>
            </div>
            {financeCategories.costosVariables.map(cat => (
              <div key={cat}>
                <label className="text-sm font-bold text-gray-600 block mb-2">{cat}</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                  <input type="text" value={(costosVariables[cat] || 0).toLocaleString('es-ES')} onChange={handleCostoVariableChange(cat)} className="w-full pl-8 p-3 border rounded-xl font-black text-gray-800" />
                </div>
              </div>
            ))}
            <div>
              <label className="text-sm font-bold text-gray-600 block mb-2">Precio Promedio de Servicio</label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500 font-bold">$</span>
                <input type="text" value={precioPromedio.toLocaleString('es-ES')} onChange={handleNumberChange(setPrecioPromedio)} className="w-full pl-8 p-3 border rounded-xl font-black text-gray-800" />
              </div>
              <p className="text-xs text-gray-400 mt-1">Lo que cobras en promedio a un cliente.</p>
            </div>
            <div className="col-span-full">
              <div className="bg-orange-50 p-3 rounded-xl border border-orange-100 flex justify-between items-center h-[50px]">
                 <span className="text-xs font-bold text-orange-600 uppercase">Total Variable Promedio (Por Servicio):</span>
                 <span className="text-xl font-black text-orange-600">${totalCostoVariable.toLocaleString('es-CL')}</span>
              </div>
            </div>
          </div>
        </div>
        </div>
      )}

      {(activeTab === 'ingresos' || activeTab === 'egresos') && (
        <div className="space-y-6">
          {activeTab === 'ingresos' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard icon={<DollarSign className="text-gray-600" />} color="bg-gray-100" title="Total Neto Filtrado (Tu Dinero)" value={`$${totalesIngresosFiltrados.neto.toLocaleString('es-CL')}`} textColor="text-gray-800" />
              <StatCard icon={<TrendingUp className="text-orange-500" />} color="bg-orange-50" title="IVA a Pagar (19%)" value={`$${totalesIngresosFiltrados.iva.toLocaleString('es-CL')}`} textColor="text-orange-500" />
              <StatCard icon={<TrendingUp className="text-green-600" />} color="bg-green-50" title="Total Bruto Filtrado (Caja)" value={`$${totalesIngresosFiltrados.bruto.toLocaleString('es-CL')}`} textColor="text-green-600" />
            </div>
          )}
          {activeTab === 'egresos' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <StatCard icon={<TrendingDown className="text-red-600" />} color="bg-red-50" title="Total Egresos Filtrados" value={`$${metricasEgresos.total.toLocaleString('es-CL')}`} textColor="text-red-600" />
              <StatCard icon={<Target className="text-orange-500" />} color="bg-orange-50" title="Promedio por Egreso" value={`$${metricasEgresos.promedio.toLocaleString('es-CL')}`} textColor="text-orange-600" />
              <StatCard icon={<DollarSign className="text-gray-600" />} color="bg-gray-100" title="Egreso Más Alto" value={`$${metricasEgresos.mayor.toLocaleString('es-CL')}`} textColor="text-gray-800" />
            </div>
          )}

          <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
            <div className="p-4 border-b bg-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h3 className="font-bold text-gray-800 flex items-center gap-2"><Filter size={18} /> Filtros de Búsqueda</h3>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} className="p-2 border rounded-lg bg-white" title="Desde" />
                <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} className="p-2 border rounded-lg bg-white" title="Hasta" />
                <select value={filterMethod} onChange={e => setFilterMethod(e.target.value)} className="p-2 border rounded-lg bg-white font-medium">
                  <option value="all">Cualquier Medio de Pago</option>
                  <option value="Efectivo">Efectivo</option>
                  <option value="Débito">Débito</option>
                  <option value="Crédito">Crédito</option>
                  <option value="Transferencia">Transferencia</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-white text-xs text-gray-500 uppercase border-b">
                  {activeTab === 'ingresos' ? (
                    <tr>
                      <th className="px-6 py-4">Fecha</th>
                      <th className="px-6 py-4">Descripción</th>
                      <th className="px-6 py-4">Medio de Pago</th>
                      <th className="px-6 py-4 text-right">Valor Neto</th>
                      <th className="px-6 py-4 text-right">IVA (19%)</th>
                      <th className="px-6 py-4 text-right">Total Bruto</th>
                    </tr>
                  ) : (
                    <tr>
                      <th className="px-6 py-4">Fecha</th>
                      <th className="px-6 py-4">Categoría / Descripción</th>
                      <th className="px-6 py-4">Medio / Detalle</th>
                      <th className="px-6 py-4 text-right">Monto de Salida</th>
                    </tr>
                  )}
                </thead>
                <tbody>
                {filteredTransactions.length > 0 ? filteredTransactions.map(t => {
                  const isIngreso = t.type === 'ingreso';
                  const neto = Math.round(t.amount / 1.19);
                  const iva = t.amount - neto;

                  return (
                    <tr key={t.id} className="border-b last:border-b-0 hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 text-gray-600 whitespace-nowrap"><Calendar size={12} className="inline mr-2 mb-0.5"/>{new Date(t.date).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute:'2-digit' })}</td>
                      <td className="px-6 py-4 font-bold text-gray-700 max-w-sm truncate" title={t.description}>{t.description}</td>
                      <td className="px-6 py-4"><span className={`px-2.5 py-1 rounded-md text-xs font-bold ${isIngreso ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{t.detail}</span></td>
                      
                      {activeTab === 'ingresos' ? (
                        <>
                          <td className="px-6 py-4 text-right text-gray-600">${neto.toLocaleString('es-CL')}</td>
                          <td className="px-6 py-4 text-right text-gray-500">${iva.toLocaleString('es-CL')}</td>
                          <td className="px-6 py-4 text-right font-black text-green-600">+${t.amount.toLocaleString('es-CL')}</td>
                        </>
                      ) : (
                        <td className="px-6 py-4 text-right font-black text-red-500">-${t.amount.toLocaleString('es-CL')}</td>
                      )}
                    </tr>
                  );
                }) : (
                  <tr><td colSpan={activeTab === 'ingresos' ? "6" : "4"} className="px-6 py-12 text-center text-gray-400 italic">No hay {activeTab} registrados con los filtros actuales.</td></tr>
                )}
              </tbody>
              {activeTab === 'ingresos' && filteredTransactions.length > 0 && (
                <tfoot className="bg-gray-50 font-black text-gray-800 border-t-2 border-gray-200">
                  <tr>
                    <td colSpan="3" className="px-6 py-4 text-right uppercase text-xs text-gray-500">Totales del periodo filtrado:</td>
                    <td className="px-6 py-4 text-right">${totalesIngresosFiltrados.neto.toLocaleString('es-CL')}</td>
                    <td className="px-6 py-4 text-right text-orange-500">${totalesIngresosFiltrados.iva.toLocaleString('es-CL')}</td>
                    <td className="px-6 py-4 text-right text-green-600">${totalesIngresosFiltrados.bruto.toLocaleString('es-CL')}</td>
                  </tr>
                </tfoot>
              )}
              {activeTab === 'egresos' && filteredTransactions.length > 0 && (
                <tfoot className="bg-gray-50 font-black text-gray-800 border-t-2 border-gray-200">
                  <tr>
                    <td colSpan="3" className="px-6 py-4 text-right uppercase text-xs text-gray-500">Total de salidas filtradas ({metricasEgresos.cantidad} movs):</td>
                    <td className="px-6 py-4 text-right text-red-600">-${metricasEgresos.total.toLocaleString('es-CL')}</td>
                  </tr>
                </tfoot>
              )}
            </table>
            </div>
          </div>

          {activeTab === 'egresos' && egresosPorCategoria.length > 0 && (
            <div className="bg-white p-6 rounded-2xl border shadow-sm">
              <h3 className="font-bold text-gray-800 mb-4">Distribución de Gastos</h3>
              <div className="space-y-4">
                {egresosPorCategoria.map((cat, index) => (
                  <div key={index}>
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-bold text-gray-700 truncate pr-4">{cat.name}</span>
                      <span className="font-black text-red-500">${cat.amount.toLocaleString('es-CL')}</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2.5">
                      <div 
                        className="bg-red-400 h-2.5 rounded-full transition-all duration-500" 
                        style={{ width: `${(cat.amount / maxEgresoCat) * 100}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};