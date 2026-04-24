import React, { useState, useEffect, useMemo } from 'react';
import { Store, Clock, LogOut } from 'lucide-react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './firebase';
import * as data from './data';

// Importar componentes de layout y vistas
import { Sidebar } from './Sidebar';
import { Dashboard } from './Dashboard';
import { CajaView } from './CajaView';
import { ServiciosView } from './ServiciosView';
import { ClientesView } from './ClientesView';
import { POSView } from './POSView';
import { ConfiguracionView } from './ConfiguracionView';
import { TallerView } from './TallerView';
import { FinanzasView } from './FinanzasView';
import { LoginView } from './LoginView';

const App = () => {
  // --- ESTADO DE AUTENTICACIÓN ---
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
    });
    return () => unsubscribe();
  }, []);

  // --- ESTADO PRINCIPAL ---
  const [activeTab, setActiveTab] = useState('dashboard');
  const [colors, setColors] = useState({
    primary: '#4338CA',
    secondary: '#10B981',
    accent: '#F59E0B',
    background: '#F9FAFB'
  });

  // Inyectar variables de CSS para que Tailwind las use
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--color-primary', colors.primary);
    root.style.setProperty('--color-secondary', colors.secondary);
    root.style.setProperty('--color-accent', colors.accent);
    root.style.setProperty('--color-background', colors.background);
  }, [colors]);

  // Estados de datos (Asegúrate de que 'data' esté correctamente importado)
  const [businessInfo, setBusinessInfo] = useState(data.businessInfo || {});
  const [services, setServices] = useState(data.services || []);
  const [categories, setCategories] = useState(data.categories || []);
  const [customers, setCustomers] = useState(data.customers || []);
  const [cashSessions, setCashSessions] = useState(data.cashSessions || []);
  const [team, setTeam] = useState(data.team || []);
  const [workOrders, setWorkOrders] = useState(data.workOrders || []);
  const [transactions, setTransactions] = useState(data.transactions || []);

  const [financeCategories, setFinanceCategories] = useState({
    ingresos: ['Venta de Servicios', 'Propinas', 'Abono de cliente', 'Venta de Productos'],
    egresos: ['Arriendo', 'Sueldos', 'Servicios Básicos', 'Insumos', 'Marketing', 'Software', 'Mantenimiento', 'Otros'],
    costosFijos: ['Arriendo de Local', 'Sueldos Base', 'Servicios Básicos (Luz, Agua, Internet)', 'Marketing / Publicidad', 'Software / Suscripciones', 'Mantenimiento Preventivo'],
    costosVariables: ['Insumos Generales', 'Comisiones de Pago', 'Insumos Específicos']
  });

  // --- GESTIÓN DE PERMISOS Y ROLES ---
  const [operatorPermissions, setOperatorPermissions] = useState({
    dashboard: true, pos: false, taller: true, caja: false, clientes: false, servicios: false, finanzas: false, configuracion: false,
  });
  const [sellerPermissions, setSellerPermissions] = useState({
    dashboard: true, pos: true, taller: false, caja: true, clientes: true, servicios: false, finanzas: false, configuracion: false,
  });

  const currentUserRole = useMemo(() => {
    if (!user || !user.email) return 'administrador'; // Por defecto admin si no hay equipo aún
    const member = team.find(m => m.email.toLowerCase() === user.email.toLowerCase());
    return member ? member.role : 'administrador';
  }, [user, team]);

  const hasPermission = (tabId) => {
    if (currentUserRole === 'administrador') return true;
    if (currentUserRole === 'operario') return operatorPermissions[tabId];
    if (currentUserRole === 'vendedor') return sellerPermissions[tabId];
    return false;
  };

  useEffect(() => {
    if (user && !hasPermission(activeTab)) {
      const tabs = ['dashboard', 'pos', 'taller', 'caja', 'clientes', 'servicios', 'finanzas', 'configuracion'];
      const firstAllowed = tabs.find(hasPermission);
      if (firstAllowed) setActiveTab(firstAllowed);
    }
  }, [currentUserRole, operatorPermissions, sellerPermissions, activeTab, user]);

  // Estado específico del POS
  const [posStep, setPosStep] = useState(1);
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [posSelection, setPosSelection] = useState({ parent: null, sub: null });

  // Transforma las órdenes de trabajo (que pueden tener múltiples items) 
  // en un historial de ventas plano, para ser usado por el Dashboard y la Caja.
  const salesHistory = useMemo(() => {
    return workOrders.flatMap(order => 
      order.items.map(item => ({
        id: item.cartId, // ID único del item en el carrito
        orderId: order.id, // ID del comprobante/folio para agrupar
        service: item, // El objeto del servicio con nombre, etc.
        customer: order.customer, // El cliente de la orden
        price: item.price, // El precio del servicio individual
        date: order.dateCreated, // La fecha en que se creó la orden
      }))
    ).sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [workOrders]);

  const isCashRegisterOpen = cashSessions.some(s => s.status === 'open');

  // Renderizado condicional de vistas
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard salesHistory={salesHistory} workOrders={workOrders} />;
      case 'caja': return <CajaView cashSessions={cashSessions} setCashSessions={setCashSessions} team={team} salesHistory={salesHistory} transactions={transactions} setTransactions={setTransactions} financeCategories={financeCategories} />;
      case 'servicios': return <ServiciosView services={services} setServices={setServices} categories={categories} setCategories={setCategories} />;
      case 'clientes': return <ClientesView customers={customers} setCustomers={setCustomers} />;
      case 'pos': return <POSView 
        posStep={posStep} setPosStep={setPosStep} 
        cart={cart} setCart={setCart} 
        selectedCustomer={selectedCustomer} setSelectedCustomer={setSelectedCustomer} 
        posSelection={posSelection} setPosSelection={setPosSelection} 
        customers={customers} setCustomers={setCustomers} 
        categories={categories} setCategories={setCategories} 
        services={services} 
        setServices={setServices} 
        businessInfo={businessInfo} 
        setTransactions={setTransactions}
        workOrders={workOrders}
        setWorkOrders={setWorkOrders} 
        isCashRegisterOpen={isCashRegisterOpen}
        setActiveTab={setActiveTab}
      />;
      case 'configuracion': return <ConfiguracionView businessInfo={businessInfo} setBusinessInfo={setBusinessInfo} team={team} setTeam={setTeam} colors={colors} setColors={setColors} financeCategories={financeCategories} setFinanceCategories={setFinanceCategories} operatorPermissions={operatorPermissions} setOperatorPermissions={setOperatorPermissions} sellerPermissions={sellerPermissions} setSellerPermissions={setSellerPermissions} />;
      case 'taller': return <TallerView workOrders={workOrders} setWorkOrders={setWorkOrders} businessInfo={businessInfo} transactions={transactions} setTransactions={setTransactions} isCashRegisterOpen={isCashRegisterOpen} />;
      case 'finanzas': return <FinanzasView transactions={transactions} financeCategories={financeCategories} />;
      default: return <Dashboard salesHistory={salesHistory} workOrders={workOrders} />;
    }
  };

  if (loadingAuth) {
    return <div className="h-screen w-screen flex items-center justify-center bg-brand-background"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-primary"></div></div>;
  }

  if (!user) {
    return <LoginView />;
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden text-gray-900 font-sans bg-brand-background transition-colors duration-300">
      <header className="h-20 bg-white border-b border-gray-200 px-8 flex items-center justify-between shrink-0 shadow-sm z-20 relative">
          <div className="flex items-center gap-4">
            {businessInfo.logo ? (
              <img src={businessInfo.logo} alt="Logo" className="h-10 object-contain" />
            ) : (
              <div className="h-10 w-10 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400">
                <Store size={20} />
              </div>
            )}
            <div>
              <h2 className="text-sm font-black text-gray-800 uppercase tracking-tighter">
                {businessInfo.razonSocial || "Mi Negocio"}
              </h2>
              <p className="text-xs text-brand-primary font-bold uppercase tracking-widest">
                {activeTab.replace('_', ' ')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="hidden md:flex flex-col text-right">
              <p className="text-xs font-black text-gray-800">
                {new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
              </p>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider">Caja: ABIERTA</p>
            </div>
            <div className="w-10 h-10 bg-brand-primary/10 rounded-full flex items-center justify-center text-brand-primary border border-brand-primary/20">
              <Clock size={20} />
            </div>
            <button onClick={() => signOut(auth)} title="Cerrar Sesión" className="flex items-center gap-2 text-sm font-bold text-red-500 hover:bg-red-50 p-2 rounded-xl transition-colors border border-transparent hover:border-red-100">
              <LogOut size={18} />
            </button>
          </div>
        </header>
      <Sidebar 
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        businessInfo={businessInfo}
        hasPermission={hasPermission}
      />
      <main className="flex-1 overflow-y-auto relative">
        <div className={`mx-auto w-full ${activeTab === 'taller' ? 'py-8 px-[30px] max-w-full' : 'p-8 max-w-7xl'}`}>
          {renderActiveView()}
        </div>
      </main>
    </div>
  );
}

export default App;