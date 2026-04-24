import React, { useState, useRef, useMemo } from 'react';
import { Search, UserPlus, ArrowLeft, FileText, Trash2, Phone, Mail, MapPin, Percent, Download, CheckCircle, Lock, Unlock } from 'lucide-react';
import * as icons from 'lucide-react';
import { Modal } from './Modal';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { IconPicker } from './IconPicker';

export const POSView = ({
  posStep, setPosStep, 
  cart, setCart,
  selectedCustomer, setSelectedCustomer,
  posSelection, setPosSelection,
  customers, setCustomers, 
  categories, setCategories,
  services, setServices, businessInfo, 
  setTransactions,
  workOrders,
  setWorkOrders,
  isCashRegisterOpen,
  setActiveTab
}) => {
  const nextStep = () => setPosStep(prev => prev + 1);
  const prevStep = () => setPosStep(prev => prev - 1);
  const receiptRef = useRef(null);
  
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [serviceToAdd, setServiceToAdd] = useState(null);
  const [serviceDetails, setServiceDetails] = useState('');
  const [serviceQuantity, setServiceQuantity] = useState(1);
  const [voucherId, setVoucherId] = useState(null);
  const [isDiscountActive, setIsDiscountActive] = useState(false);
  const [discountValue, setDiscountValue] = useState('');
  const [isPartialPayment, setIsPartialPayment] = useState(false);
  const [partialAmount, setPartialAmount] = useState('');
  const [partialPercent, setPartialPercent] = useState('50');
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryTime, setDeliveryTime] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Efectivo');
  const [successMessage, setSuccessMessage] = useState('');
  const [creationDate, setCreationDate] = useState(null);
  const [isNewClientModalOpen, setIsNewClientModalOpen] = useState(false);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    email: '',
    address: '',
    comuna: '',
    contactMethod: 'Instagram'
  });
  const [isNewCategoryModalOpen, setIsNewCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [isNewServiceModalOpen, setIsNewServiceModalOpen] = useState(false);
  const [ivaIncluded, setIvaIncluded] = useState(true);
  const [newService, setNewService] = useState({
    category: '',
    subcategory: '',
    name: '',
    id: '', price: '',
    icon: 'Scissors'
  });
  const [isEditingPolicies, setIsEditingPolicies] = useState(false);
  const [policies, setPolicies] = useState(
    '1. Plazo de retiro máximo 30 días.\n2. No se aceptan cambios sin boleta.\n3. El abono mínimo es del 50% para iniciar el servicio.'
  );

  const predefinedPolicies = {
    standard: '1. Plazo de retiro máximo 30 días.\n2. No se aceptan cambios sin boleta.\n3. El abono mínimo es del 50% para iniciar el servicio.',
    express: '1. Servicio express con entrega en 24 horas.\n2. El pago debe ser del 100% por adelantado.\n3. No se realizan ajustes posteriores.',
    promocion: '1. Válido solo por el día de la promoción.\n2. No acumulable con otros descuentos.\n3. Pago completo requerido.'
  };

  const categoryColors = [
    'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
    'bg-pink-50 text-pink-700 border-pink-200 hover:bg-pink-100',
    'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100',
    'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
    'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100',
    'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
  ];

  const contactOptions = ["Instagram", "Facebook", "Google Maps", "TikTok", "Recomendación"];

  const handleSelectCustomer = (customer) => {
    setSelectedCustomer(customer);
    if (cart.length === 0) { // Si es una venta nueva (carrito vacío), genera un nuevo folio.
      let nextNumber = 1;
      if (workOrders && workOrders.length > 0) {
        const folios = workOrders
          .map(wo => {
            const match = wo.id.match(/^F-(\d+)$/);
            return match ? parseInt(match[1], 10) : 0;
          })
          .filter(num => !isNaN(num));
        if (folios.length > 0) {
          nextNumber = Math.max(...folios) + 1;
        }
      }
      const newVoucherId = `F-${String(nextNumber).padStart(6, '0')}`;
      setVoucherId(newVoucherId);
      setCreationDate(new Date());
    }
    nextStep();
  };

  const handleSelectService = (service) => {
    setServiceToAdd(service);
    setServiceDetails('');
    setServiceQuantity(1);
    setIsDetailModalOpen(true);
  };

  const handleConfirmAddToCart = (e) => {
    e.preventDefault();
    if (!serviceToAdd) return;

    const qty = parseInt(serviceQuantity, 10) || 1;

    setCart([...cart, { 
      ...serviceToAdd, 
      cartId: crypto.randomUUID(),
      description: serviceDetails,
      quantity: qty,
      price: serviceToAdd.price * qty,
      basePrice: serviceToAdd.price
    }]);

    setIsDetailModalOpen(false);
    setServiceToAdd(null);
    setServiceDetails('');
    setServiceQuantity(1);
    setPosStep(2); // Vuelve a la selección de categoría
    setPosSelection({ parent: null, sub: null });
  };

  const handleNewCustomerChange = (e) => {
    const { name, value } = e.target;
    setNewCustomer(prev => ({ ...prev, [name]: value }));
  };

  const handleAddNewCustomer = (e) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.phone) {
      alert('El nombre y el teléfono son obligatorios.');
      return;
    }
    const customerToAdd = { id: crypto.randomUUID(), ...newCustomer };
    setCustomers(prev => [customerToAdd, ...prev]);
    setIsNewClientModalOpen(false);
    setNewCustomer({ name: '', phone: '', email: '', address: '', comuna: '', contactMethod: 'Instagram' });
    // Selecciona automáticamente al nuevo cliente y avanza
    handleSelectCustomer(customerToAdd);
  };

  const handleAddNewCategory = (e) => {
    e.preventDefault();
    if (!newCategoryName) {
      alert('El nombre de la categoría es obligatorio.');
      return;
    }
    const categoryToAdd = {
      id: crypto.randomUUID(),
      name: newCategoryName,
      subcategories: [] // Inicia sin subcategorías
    };
    setCategories(prev => [...prev, categoryToAdd]);
    setIsNewCategoryModalOpen(false);
    setNewCategoryName('');
  };

  // --- Lógica para Nuevo Servicio Rápido ---

  const availableSubcategories = useMemo(() => {
    const selectedCategory = categories.find(c => c.name === newService.category);
    return selectedCategory ? selectedCategory.subcategories : [];
  }, [newService.category, categories]);

  const handleNewServiceInputChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  const handleNewServicePriceChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const numberValue = rawValue === '' ? '' : parseInt(rawValue, 10);
    setNewService(prev => ({ ...prev, price: numberValue }));
  };
  
  const handleNewServiceCategoryChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value, subcategory: '' }));
  };

  const handleAddNewService = (e) => {
    e.preventDefault();
    const basePrice = newService.price || 0;
    const finalPrice = ivaIncluded ? Math.round(basePrice * 1.19) : basePrice;
    
    const finalCategory = newService.category.trim();
    const finalSubcategory = newService.subcategory.trim();

    const serviceToAdd = { ...newService, category: finalCategory, subcategory: finalSubcategory, price: finalPrice, icon: newService.icon || 'Package' };

    if (!serviceToAdd.id || !serviceToAdd.name || !serviceToAdd.price || !finalCategory || !finalSubcategory) {
        alert("Por favor, complete todos los campos del servicio.");
        return;
    }

    const categoryExists = categories.find(c => c.name.toLowerCase() === finalCategory.toLowerCase());
    if (categoryExists) {
      const subcategoryExists = categoryExists.subcategories.some(s => s.toLowerCase() === finalSubcategory.toLowerCase());
      if (!subcategoryExists) {
        const updatedCategories = categories.map(c => 
          c.id === categoryExists.id 
            ? { ...c, subcategories: [...c.subcategories, finalSubcategory].sort() } 
            : c
        );
        setCategories(updatedCategories);
      }
    } else {
      const newCategoryData = { id: crypto.randomUUID(), name: finalCategory, subcategories: [finalSubcategory] };
      setCategories(prev => [...prev, newCategoryData].sort((a, b) => a.name.localeCompare(b.name)));
    }

    setServices(prev => [serviceToAdd, ...prev].sort((a, b) => a.category.localeCompare(b.category)));
    setIsNewServiceModalOpen(false);
  };

  const openNewServiceModal = () => {
    const nextIdNumber = services.length + 1;
    const suggestedId = `srv-${String(nextIdNumber).padStart(5, '0')}`;
    setIvaIncluded(true);
    setNewService({
      category: posSelection.parent?.name || '',
      subcategory: posSelection.sub || '',
      name: '',
      id: suggestedId,
      price: '',
      icon: 'Scissors'
    });
    setIsNewServiceModalOpen(true);
  };

  // --- CÁLCULOS GLOBALES DE VENTA ---
  const subtotal = cart.reduce((acc, curr) => acc + curr.price, 0);
  const discountAmount = isDiscountActive ? parseFloat(discountValue) || 0 : 0;
  const total = subtotal - discountAmount;
  const amountToPay = isPartialPayment ? (parseFloat(partialAmount) || 0) : Math.round(total);
  const pendingBalance = Math.max(Math.round(total) - amountToPay, 0);

  const generatePdfData = async () => {
    if (!receiptRef.current) return null;

    const receiptElement = receiptRef.current;
    const elementsToHide = receiptElement.querySelectorAll('.no-print');
    elementsToHide.forEach(el => el.style.visibility = 'hidden');
    receiptElement.style.filter = 'grayscale(100%)';

    try {
      const canvas = await html2canvas(receiptElement, {
        scale: 3,
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdfWidth = 80; 
      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;
      const aspectRatio = canvasHeight / canvasWidth;
      const pdfHeight = pdfWidth * aspectRatio;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pdfWidth, pdfHeight]
      });

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      return pdf.output('datauristring');
    } catch (err) {
      console.error("Error al generar los datos del PDF:", err);
      return null;
    } finally {
      elementsToHide.forEach(el => el.style.visibility = 'visible');
      receiptElement.style.filter = 'none';
    }
  };

  const handleDownloadPdf = async () => {
    if (cart.length === 0) {
      alert("El carrito está vacío. Agregue servicios para finalizar la venta.");
      return;
    }

    const filename = `comprobante-${voucherId || 'venta'}.pdf`;
    const pdfData = await generatePdfData();
    if (pdfData) {
      const link = document.createElement('a');
      link.href = pdfData;
      link.download = filename;
      link.click();
      alert('Comprobante PDF descargado.');
    }
  };

  const handleRegisterSale = async () => {
    if (cart.length === 0) {
      alert('No se puede registrar una venta con el carrito vacío.');
      return;
    }

    if (!deliveryDate || !deliveryTime) {
      alert('Por favor, ingrese la fecha y hora de entrega para registrar la venta.');
      return;
    }

    if (isPartialPayment && (amountToPay < 0 || amountToPay > total)) {
      alert('El monto del abono ingresado no es válido.');
      return;
    }

    const pdfData = await generatePdfData();
    
    const fullDeliveryDate = `${deliveryDate}T${deliveryTime}`;

    const newWorkOrder = {
      id: voucherId,
      customer: selectedCustomer,
      items: cart,
      totals: { subtotal, discountAmount, total, abono: amountToPay, pending: pendingBalance },
      dateCreated: creationDate || new Date(), // This is the creation date, not delivery date
      status: 'Ingresada', // New initial status for Kanban board
      deliveryDate: fullDeliveryDate,
      pdfDataUri: pdfData
    };

    // Crear una transacción de ingreso para FinanzasView
    const newIncomeTransaction = {
      id: crypto.randomUUID(),
      type: 'ingreso',
      amount: Math.round(amountToPay),
      description: isPartialPayment ? `Abono de servicio (Folio: ${voucherId})` : `Venta de servicios (Folio: ${voucherId})`,
      detail: paymentMethod,
      date: new Date()
    };

    if (amountToPay > 0) {
      setTransactions(prev => [newIncomeTransaction, ...prev]);
    }
    setWorkOrders(prev => [newWorkOrder, ...prev]);
    alert('Venta registrada con éxito en el Taller.');
    setCart([]);
    setSelectedCustomer(null);
    setPosStep(1);
    setPosSelection({ parent: null, sub: null });
    setVoucherId(null);
    setIsDiscountActive(false);
    setDiscountValue('');
    setIsPartialPayment(false);
    setPartialAmount('');
    setPartialPercent('50');
    setDeliveryDate('');
    setDeliveryTime('');
    setPaymentMethod('Efectivo');
    setCreationDate(null);

    // 2. Mostrar mensaje de confirmación temporal
    setSuccessMessage('¡Venta registrada exitosamente! El comprobante está listo para un nuevo ingreso.');
    setTimeout(() => {
      setSuccessMessage('');
    }, 4000);
  };

  // Si la caja está cerrada, se bloquea la vista de ventas
  if (!isCashRegisterOpen) {
    return (
      <div className="flex flex-col items-center justify-center h-[70vh]">
        <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-6 shadow-sm">
          <Lock size={40} />
        </div>
        <h2 className="text-3xl font-black text-gray-800 mb-2">Caja Cerrada</h2>
        <p className="text-gray-500 mb-8 max-w-md text-center leading-relaxed">Para registrar nuevas ventas y emitir comprobantes, primero debes realizar la apertura de caja del día.</p>
        <button 
          onClick={() => setActiveTab('caja')}
          className="bg-brand-primary hover:brightness-90 text-white font-black text-xl px-12 py-5 rounded-2xl transition-all shadow-lg flex items-center gap-3"
        >
          <Unlock size={24} /> Ir a Gestión de Caja
        </button>
      </div>
    );
  }

  return (
    <>
    {successMessage && (
      <div className="fixed top-24 left-1/2 transform -translate-x-1/2 z-50 bg-gray-800 text-white px-6 py-4 rounded-2xl shadow-2xl font-bold flex items-center gap-3 transition-all">
        <CheckCircle className="text-green-400" size={24} />
        {successMessage}
      </div>
    )}
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-full">
      <div className="lg:col-span-8 bg-white rounded-2xl border shadow-sm flex flex-col overflow-hidden">
        <div className="p-4 border-b bg-gray-50/50 flex justify-between items-center">
          <div className="flex items-center gap-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              {posStep > 1 && <button onClick={prevStep} className="p-1 hover:bg-gray-200 rounded-lg"><ArrowLeft size={16}/></button>}
              Punto de Venta
            </h3>
            <div className="flex items-center gap-2 border-l pl-4">
                <button onClick={() => setIsNewClientModalOpen(true)} className="flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-gray-50 transition-all">
                  <UserPlus size={14} /> Nuevo Cliente
                </button>
                <button onClick={openNewServiceModal} className="flex items-center justify-center gap-2 bg-white border border-gray-300 text-gray-700 font-bold px-3 py-1.5 rounded-lg text-xs hover:bg-gray-50 transition-all">
                  + Nuevo Servicio
                </button>
            </div>
          </div>
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Paso {posStep} de 4</span>
        </div>
        <div className="flex-1 p-6 overflow-y-auto">
          {posStep === 1 && (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-bold text-gray-500 uppercase text-xs">Seleccionar Cliente</h4>
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
                  <input type="text" placeholder="Buscar cliente..." className="w-full md:w-64 pl-10 pr-4 py-2 border rounded-xl" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                {customers.map(c => (
                  <button 
                    key={c.id} 
                    onClick={() => handleSelectCustomer(c)}
                    className={`p-4 border rounded-2xl text-left hover:border-brand-primary transition-all ${selectedCustomer?.id === c.id ? 'border-brand-primary bg-brand-primary/5' : 'bg-white'} space-y-1`}
                  >
                    <p className="font-bold">{c.name}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-2"><Phone size={12} /> {c.phone || 'N/A'}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-2 truncate"><Mail size={12} /> {c.email || 'N/A'}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-2"><MapPin size={12} /> {c.address || 'N/A'}{c.comuna ? `, ${c.comuna}` : ''}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
          {posStep === 2 && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-500 uppercase text-xs mb-4">Categoría Principal</h4>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {categories.map((c, index) => {
                  const colorClass = categoryColors[index % categoryColors.length];
                  const firstServiceOfCategory = services.find(s => s.category === c.name);
                  const categoryIcon = firstServiceOfCategory?.icon || 'Package';
                  const IconComponent = icons[categoryIcon] || icons.Package;
                  return (
                  <button 
                    key={c.id}
                    onClick={() => { setPosSelection({...posSelection, parent: c}); nextStep(); }}
                    className={`h-32 p-4 border rounded-2xl flex flex-col items-center justify-center gap-2 transition-all group ${colorClass}`}
                  >
                    <div className="w-12 h-12 rounded-full bg-white/60 flex items-center justify-center group-hover:bg-white shadow-sm"><IconComponent size={24}/></div>
                    <span className="font-bold">{c.name}</span>
                  </button>
                )})}
              </div>
            </div>
          )}
          {posStep === 3 && posSelection.parent && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-500 uppercase text-xs">Subcategoría - {posSelection.parent.name}</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {posSelection.parent.subcategories.map(sub => (
                  <button 
                    key={sub}
                    onClick={() => { setPosSelection({...posSelection, sub}); nextStep(); }}
                    className="p-6 border rounded-2xl font-bold text-gray-700 hover:border-brand-primary hover:bg-brand-primary/10 transition-all"
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}
          {posStep === 4 && posSelection.parent && posSelection.sub && (
            <div className="space-y-4">
              <h4 className="font-bold text-gray-500 uppercase text-xs">Seleccionar Servicio</h4>
              <div className="space-y-2">
                {services
                  .filter(s => s.category === posSelection.parent.name && s.subcategory === posSelection.sub)
                  .map(s => (
                    <button 
                      key={s.id}
                      onClick={() => handleSelectService(s)}
                      className="w-full flex justify-between items-center p-4 border rounded-xl hover:border-brand-primary hover:bg-brand-primary/10 transition-all"
                    >
                      <div className="flex items-center gap-4 text-left">
                        {React.createElement(icons[s.icon] || icons.Package, { size: 20, className: "text-brand-primary" })}
                        <div>
                          <p className="font-bold text-gray-800">{s.name}</p>
                          <p className="text-xs text-gray-500">{s.description}</p>
                        </div>
                      </div>
                      <p className="font-black text-brand-primary">${s.price.toLocaleString('es-CL')}</p>
                    </button>
                  ))}
              </div>
            </div>
          )}
        </div>
        
        {/* BLOQUE DE CONFIGURACIÓN Y CIERRE DE VENTA MOVIDO AL PANEL PRINCIPAL */}
        <div className="p-4 md:p-6 bg-gray-50 border-t flex flex-col gap-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 no-print">
            {/* Columna Izquierda: Pagos y Descuentos */}
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="discount-toggle" 
                    checked={isDiscountActive} 
                    onChange={(e) => {
                        setIsDiscountActive(e.target.checked);
                        if (!e.target.checked) setDiscountValue('');
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                  />
                  <label htmlFor="discount-toggle" className="font-bold text-gray-600">Aplicar Descuento ($)</label>
                </div>
                {isDiscountActive && (
                  <div className="relative">
                    <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                    <input 
                        type="number" 
                        value={discountValue}
                        onChange={(e) => setDiscountValue(e.target.value)}
                        className="w-24 rounded-md border-gray-300 pl-5 pr-2 py-1 text-right font-bold bg-white"
                        placeholder="0"
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <input 
                    type="checkbox" 
                    id="partial-payment-toggle" 
                    checked={isPartialPayment} 
                    onChange={(e) => {
                        setIsPartialPayment(e.target.checked);
                        if (!e.target.checked) {
                            setPartialAmount('');
                        } else {
                            setPartialPercent('50');
                            setPartialAmount(Math.round(total * 0.5));
                        }
                    }}
                    className="h-4 w-4 rounded border-gray-300 text-brand-primary focus:ring-brand-primary"
                  />
                  <label htmlFor="partial-payment-toggle" className="font-bold text-gray-600">Abono / Pago Parcial</label>
                </div>
                {isPartialPayment && (
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <input 
                          type="number" 
                          value={partialPercent}
                          onChange={(e) => {
                              const pct = e.target.value;
                              setPartialPercent(pct);
                              setPartialAmount(Math.round(total * (pct / 100)));
                          }}
                          className="w-16 rounded-md border-gray-300 pr-5 pl-2 py-1 text-right font-bold bg-white"
                          placeholder="0"
                      />
                      <span className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400">%</span>
                    </div>
                    <span className="text-gray-400 font-bold">-</span>
                    <div className="relative">
                      <span className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400">$</span>
                      <input 
                          type="number" 
                          value={partialAmount}
                          onChange={(e) => {
                              const amt = e.target.value;
                              setPartialAmount(amt);
                              if (total > 0) setPartialPercent(Math.round((amt / total) * 100));
                          }}
                          className="w-24 rounded-md border-gray-300 pl-5 pr-2 py-1 text-right font-bold bg-white"
                          placeholder="0"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="text-sm font-bold text-gray-600 block mb-1">Medio de Pago</label>
                <select 
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full p-2 border rounded-lg bg-white font-bold text-brand-primary"
                >
                  <option value="Efectivo">Efectivo (Ingresa al Cajón)</option>
                  <option value="Débito">Débito</option>
                  <option value="Crédito">Crédito</option>
                  <option value="Transferencia">Transferencia</option>
                </select>
              </div>
            </div>

            {/* Columna Derecha: Fechas y Acciones */}
            <div className="space-y-4 flex flex-col justify-end">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-bold text-gray-600 block mb-1">Fecha de Entrega</label>
                  <input type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} className="w-full p-2 border rounded-lg bg-white" />
                </div>
                <div>
                  <label className="text-sm font-bold text-gray-600 block mb-1">Hora Estimada</label>
                  <select value={deliveryTime} onChange={(e) => setDeliveryTime(e.target.value)} className="w-full p-2 border rounded-lg bg-white">
                    <option value="">Seleccionar...</option>
                    {Array.from({ length: 13 }, (_, i) => i + 8).map(hour => {
                      const timeString = `${String(hour).padStart(2, '0')}:00`;
                      return <option key={timeString} value={timeString}>{timeString}</option>;
                    })}
                  </select>
                </div>
              </div>
              <div>
                <button onClick={handleDownloadPdf} disabled={cart.length === 0} className="w-full flex items-center justify-center gap-2 bg-white border border-gray-200 text-gray-700 font-bold px-4 py-3 rounded-lg text-sm hover:bg-gray-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"><Download size={18} /> Descargar Comprobante (PDF)</button>
              </div>
            </div>
          </div>
          <button disabled={cart.length === 0} onClick={handleRegisterSale} className={`w-full mt-2 py-4 rounded-xl font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${cart.length === 0 ? 'bg-gray-200 text-gray-400' : 'bg-brand-primary text-white shadow-lg hover:brightness-90'}`}>Registrar Venta</button>
        </div>
      </div>
      <div className="lg:col-span-4 flex flex-col gap-4">
        <div className="flex-1 bg-white rounded-2xl border shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b flex items-center gap-2">
            <FileText size={16} className="text-brand-primary" />
            <h3 className="font-bold text-gray-800 uppercase text-xs tracking-wider">Previsualización del Comprobante</h3>
          </div>
          <div ref={receiptRef} className="flex-1 p-6 space-y-6 overflow-y-auto bg-white">
            <div className="text-center pb-4 border-b border-dashed">
              {businessInfo.logo && (
                <img src={businessInfo.logo} alt="Logo del Negocio" className="h-16 mx-auto mb-2 object-contain" />
              )}
              <h2 className="text-lg font-black uppercase tracking-tighter">{businessInfo.razonSocial}</h2>
              <p className="text-[10px] text-gray-500">{businessInfo.rut} | {businessInfo.address}</p>
              {voucherId && (
                <p className="mt-2 text-sm font-bold text-gray-700">FOLIO: {voucherId}</p>
              )}
              {creationDate && (
                <p className="text-[10px] text-gray-500">
                  {creationDate.toLocaleString('es-ES', {
                    year: 'numeric', month: 'long', day: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                  })}
                </p>
              )}
            </div>
            {selectedCustomer ? (
              <div className="text-xs bg-gray-50 p-3 rounded-lg border space-y-1">
                <p className="font-bold text-gray-800">CLIENTE: {selectedCustomer.name}</p>
                <p className="text-gray-500">TELÉFONO: {selectedCustomer.phone || 'N/A'}</p>
                <p className="text-gray-500">CORREO: {selectedCustomer.email || 'N/A'}</p>
                <p className="text-gray-500">DIRECCIÓN: {selectedCustomer.address || 'N/A'}{selectedCustomer.comuna ? `, ${selectedCustomer.comuna}` : ''}</p>
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-gray-400 italic">No hay cliente seleccionado</div>
            )}
            {deliveryDate && deliveryTime && (
              <div className="text-center py-2 border-t border-b border-dashed">
                <p className="text-xs font-bold text-gray-500 uppercase">Fecha y Hora de Entrega</p>
                <p className="font-bold text-gray-800">{new Date(`${deliveryDate}T${deliveryTime}`).toLocaleDateString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} a las {deliveryTime} hrs.</p>
              </div>
            )}
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black uppercase text-gray-400 border-b pb-1">
                <span className="flex-1">Servicios Solicitados</span>
                <span className="w-12 text-center">Cant.</span>
                <span className="w-20 text-right">Monto</span>
              </div>
              {cart.length > 0 ? (
                cart.map((item) => (
                  <div key={item.cartId} className="flex items-start text-xs border-b border-gray-50 py-2">
                    <div className="flex-1 pr-2">
                      <div className="flex justify-between">
                        <p className="font-bold text-gray-800 uppercase">{item.name}</p>
                        <button onClick={() => setCart(cart.filter(c => c.cartId !== item.cartId))} className="no-print"><Trash2 size={12} className="text-red-300 hover:text-red-500"/></button>
                      </div>
                      <p className="text-gray-500 italic whitespace-pre-wrap">{item.description || 'Sin nota'}</p>
                    </div>
                    <div className="w-12 text-center font-bold text-gray-800">{item.quantity}</div>
                    <div className="w-20 text-right">
                      <p className="font-bold text-gray-800">${item.price.toLocaleString('es-CL')}</p>
                      {item.quantity > 1 && <p className="text-[9px] text-gray-400 font-normal">(${item.basePrice.toLocaleString('es-CL')} c/u)</p>}
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-4 text-xs text-gray-400 italic">Tu carrito está vacío</p>
              )}
            </div>
            {/* --- SECCIÓN DE TOTALES (AHORA DENTRO DEL PDF) --- */}
            <div className="border-t pt-4">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500">Subtotal</span>
                  <span className="font-mono">${subtotal.toLocaleString('es-CL')}</span>
                </div>
                {isDiscountActive && discountAmount > 0 && (
                  <div className="flex justify-between text-red-500">
                    <span className="font-semibold">Descuento</span>
                    <span className="font-mono font-semibold">-${discountAmount.toLocaleString('es-CL')}</span>
                  </div>
                )}
              </div>
              <div className="flex justify-between items-end pt-2 mt-4 border-t">
                <p className="text-xs font-bold text-gray-500 uppercase">{isPartialPayment ? 'Total Servicio' : 'Total a Pagar'}</p>
                <p className="text-xl font-black text-brand-primary">${Math.round(total).toLocaleString('es-CL')}</p>
              </div>
              {isPartialPayment && (
                <>
                  <div className="flex justify-between items-end pt-1 mt-1 border-t border-dashed">
                    <p className="text-xs font-bold text-gray-500 uppercase">Abono (Pagado Hoy)</p>
                    <p className="text-base font-bold text-green-600">${amountToPay.toLocaleString('es-CL')}</p>
                  </div>
                  <div className="flex justify-between items-end pt-1">
                    <p className="text-xs font-bold text-gray-400 uppercase">Saldo Pendiente</p>
                    <p className="text-sm font-bold text-red-400">${pendingBalance.toLocaleString('es-CL')}</p>
                  </div>
                </>
              )}
            </div>
            {/* --- SECCIÓN DE POLÍTICAS (AL FINAL DEL COMPROBANTE) --- */}
            <div className="text-[9px] text-gray-400 leading-tight border-t pt-4 relative mt-4">
              <div className="flex justify-between items-center mb-1">
                <p className="font-bold uppercase underline">Políticas y Condiciones:</p>
                <button onClick={() => setIsEditingPolicies(!isEditingPolicies)} className="text-[10px] font-bold text-brand-primary hover:underline no-print">
                  {isEditingPolicies ? 'Guardar' : 'Corregir'}
                </button>
              </div>
              {/* Editor, visible solo al editar y no se imprime */}
              <div className={`space-y-2 no-print ${!isEditingPolicies && 'hidden'}`}>
                  <textarea
                    value={policies}
                    onChange={(e) => setPolicies(e.target.value)}
                    className="w-full p-2 border rounded-md text-xs text-gray-700 bg-white"
                    rows="4"
                    autoFocus
                  />
                  <div className="flex gap-1">
                    <button type="button" onClick={() => setPolicies(predefinedPolicies.standard)} className="text-[8px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded hover:bg-gray-300">Estándar</button>
                    <button type="button" onClick={() => setPolicies(predefinedPolicies.express)} className="text-[8px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded hover:bg-gray-300">Express</button>
                    <button type="button" onClick={() => setPolicies(predefinedPolicies.promocion)} className="text-[8px] bg-gray-200 text-gray-600 px-2 py-0.5 rounded hover:bg-gray-300">Promoción</button>
                  </div>
              </div>
              {/* Display, oculto al editar. Esto es lo que se imprimirá. */}
              <p className={`whitespace-pre-wrap ${isEditingPolicies && 'hidden'}`}>{policies}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
    <Modal 
      isOpen={isDetailModalOpen} 
      onClose={() => {
        setIsDetailModalOpen(false);
        setServiceToAdd(null);
        setServiceDetails('');
        setServiceQuantity(1);
      }} 
      title={`Detalles para: ${serviceToAdd?.name}`}
    >
      <form onSubmit={handleConfirmAddToCart} className="space-y-4">
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">
            Cantidad
          </label>
          <input
            type="number"
            min="1"
            value={serviceQuantity}
            onChange={(e) => setServiceQuantity(e.target.value)}
            className="w-full p-2 border rounded-lg font-bold"
            required
          />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">
            Descripción del servicio
          </label>
          <textarea
            name="serviceDetails"
            rows="5"
            value={serviceDetails}
            onChange={(e) => setServiceDetails(e.target.value)}
            className="w-full p-2 border rounded-lg"
            placeholder="Ej:&#10;- Acortar 5cm del largo&#10;- Entallar costados&#10;- Cambiar cierre"
            autoFocus
          />
          <p className="text-xs text-gray-500 mt-1">
            Ingrese los detalles específicos del arreglo. Puede usar saltos de línea.
          </p>
        </div>
        <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">
          Agregar al Comprobante
        </button>
      </form>
    </Modal>
    <Modal 
      isOpen={isNewClientModalOpen} 
      onClose={() => setIsNewClientModalOpen(false)} 
      title="Crear Nuevo Cliente"
    >
      <form onSubmit={handleAddNewCustomer} className="space-y-4">
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Nombre Completo</label>
          <input type="text" name="name" value={newCustomer.name} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg" required />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Dirección</label>
          <input type="text" name="address" value={newCustomer.address} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg" />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Comuna</label>
          <input type="text" name="comuna" value={newCustomer.comuna} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg" />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Teléfono</label>
          <input type="tel" name="phone" value={newCustomer.phone} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg" required />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Correo Electrónico</label>
          <input type="email" name="email" value={newCustomer.email} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg" />
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Medio de Contacto</label>
          <select name="contactMethod" value={newCustomer.contactMethod} onChange={handleNewCustomerChange} className="w-full p-2 border rounded-lg bg-white">
            {contactOptions.map(option => (
              <option key={option} value={option}>{option}</option>
            ))}
          </select>
        </div>
        <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">
          Guardar y Seleccionar Cliente
        </button>
      </form>
    </Modal>
    <Modal 
      isOpen={isNewCategoryModalOpen} 
      onClose={() => setIsNewCategoryModalOpen(false)} 
      title="Crear Nueva Categoría"
    >
      <form onSubmit={handleAddNewCategory} className="space-y-4">
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Nombre de la Categoría</label>
          <input 
            type="text" 
            value={newCategoryName} 
            onChange={(e) => setNewCategoryName(e.target.value)} 
            className="w-full p-2 border rounded-lg" 
            required 
            autoFocus
          />
        </div>
        <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">
          Guardar Categoría
        </button>
      </form>
    </Modal>
    <Modal 
      isOpen={isNewServiceModalOpen} 
      onClose={() => setIsNewServiceModalOpen(false)} 
      title="Crear Nuevo Servicio Rápido"
    >
      <form onSubmit={handleAddNewService} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Categoría Padre</label>
            <input list="main-categories-pos" name="category" value={newService.category} onChange={handleNewServiceCategoryChange} className="w-full p-2 border rounded-lg" placeholder="Ej: Peluquería" required />
            <datalist id="main-categories-pos">
              {categories.map(cat => <option key={cat.id} value={cat.name} />)}
            </datalist>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Segunda Categoría</label>
            <input list="sub-categories-pos" name="subcategory" value={newService.subcategory} onChange={handleNewServiceInputChange} className="w-full p-2 border rounded-lg" placeholder="Ej: Corte" required disabled={!newService.category} />
            <datalist id="sub-categories-pos">
              {availableSubcategories.map(sub => <option key={sub} value={sub} />)}
            </datalist>
          </div>
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Nombre del Servicio</label>
          <input type="text" name="name" value={newService.name} onChange={handleNewServiceInputChange} className="w-full p-2 border rounded-lg" required autoFocus/>
        </div>
        <div>
          <label className="text-sm font-bold text-gray-600 block mb-1">Icono del Servicio</label>
          <IconPicker value={newService.icon} onChange={(iconName) => setNewService(prev => ({ ...prev, icon: iconName }))} />
        </div>
        <div className="grid grid-cols-2 gap-4 items-end">
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Código Identificador</label>
            <input type="text" name="id" value={newService.id} onChange={handleNewServiceInputChange} className="w-full p-2 border rounded-lg" required />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Precio</label>
            <div className="flex items-center gap-2">
              <input 
                type="text" 
                name="price" 
                value={newService.price === '' ? '' : newService.price.toLocaleString('es-ES')} 
                onChange={handleNewServicePriceChange} 
                className="w-full p-2 border rounded-lg" required placeholder="10.000" />
              <button 
                type="button" 
                onClick={() => setIvaIncluded(!ivaIncluded)} 
                title={ivaIncluded ? "Quitar IVA (19%)" : "Incluir IVA (19%)"} 
                className={`p-2.5 rounded-lg transition-colors ${ivaIncluded ? 'bg-brand-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
              >
                <Percent size={16} />
              </button>
            </div>
            {ivaIncluded && newService.price && (
              <p className="text-xs text-gray-500 mt-1">
                Precio final con 19% IVA: <span className="font-bold">${Math.round(newService.price * 1.19).toLocaleString('es-ES')}</span>
              </p>
            )}
          </div>
        </div>
        <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">Guardar Servicio</button>
      </form>
    </Modal>
    </>
  );
};