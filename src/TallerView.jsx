import React, { useState } from 'react';
import { User, Calendar, Hash, Download, Mail, MessageSquare, Clock, ChevronDown, ChevronUp, AlertCircle, CheckCircle, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { Modal } from './Modal';

export const TallerView = ({ workOrders, setWorkOrders, businessInfo, transactions, setTransactions, isCashRegisterOpen }) => {
  const [showHistory, setShowHistory] = useState(false);
  const [baseDate, setBaseDate] = useState(new Date());
  const [draggedOrder, setDraggedOrder] = useState(null);
  const [rescheduleModal, setRescheduleModal] = useState({ isOpen: false, order: null, newDate: '', newTime: '' });
  const [historyDateFilter, setHistoryDateFilter] = useState({ from: '', to: '' });
  const [paymentModal, setPaymentModal] = useState({ isOpen: false, order: null, method: 'Efectivo' });

  const formatDeliveryDateTime = (dateString) => {
    if (!dateString) return '';
    const hasTime = dateString.includes('T');
    const d = new Date(hasTime ? dateString : `${dateString}T00:00:00`);
    if (hasTime) {
        return d.toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    }
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatDeliveryDateOnly = (dateString) => {
    if (!dateString) return '';
    const hasTime = dateString.includes('T');
    const d = new Date(hasTime ? dateString : `${dateString}T00:00:00`);
    return d.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' });
  };

  const getMonday = (d) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(date.setDate(diff));
    monday.setHours(0, 0, 0, 0);
    return monday;
  };

  
  const handleStatusChange = (orderId, newStatus) => {
    const order = workOrders.find(o => o.id === orderId);
    if (newStatus === 'Entregada' && order?.totals?.pending > 0) {
      if (!isCashRegisterOpen) {
        alert('La caja está cerrada. Debes realizar la apertura de caja del día antes de poder registrar el cobro de un saldo pendiente.');
        return;
      }
      setPaymentModal({ isOpen: true, order, method: 'Efectivo' });
      return; // Detiene el cambio de estado hasta que se pague
    }

    setWorkOrders(prevOrders =>
      prevOrders.map(order => {
        if (order.id === orderId) {
          const updatedOrder = { ...order, status: newStatus };
          if (newStatus === 'Entregada' && !order.dateDelivered) {
            updatedOrder.dateDelivered = new Date();
          }
          // Trigger WhatsApp notification if status changes to 'Listo' and it wasn't already 'Listo'
          if (newStatus === 'Listo' && order.status !== 'Listo') {
            handleSendWhatsappUpdate(updatedOrder); // This will open a new tab
          }
          // ADDED: Trigger WhatsApp notification if status changes to 'Entregada'
          if (newStatus === 'Entregada' && order.status !== 'Entregada' && !order.isWarranty) {
            handleSendWhatsappUpdate(updatedOrder);
          }
          return updatedOrder;
        }
        return order;
      })
    );
  };

  const handleConfirmPaymentAndDelivery = (e) => {
    e.preventDefault();
    const { order, method } = paymentModal;

    const newIncomeTransaction = {
      id: crypto.randomUUID(),
      type: 'ingreso',
      amount: Math.round(order.totals.pending),
      description: `Pago de saldo pendiente (Folio: ${order.id})`,
      detail: method,
      date: new Date()
    };
    
    setTransactions(prev => [newIncomeTransaction, ...prev]);

    let finalOrder;
    setWorkOrders(prevOrders => prevOrders.map(o => {
      if (o.id === order.id) {
        finalOrder = { ...o, status: 'Entregada', dateDelivered: new Date(), totals: { ...o.totals, pending: 0, abono: o.totals.total } };
        return finalOrder;
      }
      return o;
    }));

    setPaymentModal({ isOpen: false, order: null, method: 'Efectivo' });
    alert('Pago registrado exitosamente. La orden ha sido marcada como Entregada.');

    if (finalOrder && !finalOrder.isWarranty) {
      handleSendWhatsappUpdate(finalOrder);
    }
  };

  const handleWarrantyReturn = (orderId) => {
    if (window.confirm('¿Estás seguro de que deseas devolver esta orden al taller por garantía? La orden volverá al estado "Ingresada".')) {
      setWorkOrders(prevOrders =>
        prevOrders.map(order => {
          if (order.id === orderId) {
            return {
              ...order,
              status: 'Ingresada',
              dateDelivered: null,
              isWarranty: true, // Flag to prevent re-sending "Entregada" message
            };
          }
          return order;
        })
      );
      alert('La orden ha sido devuelta al taller.');
    }
  };

  const handleSendWhatsappUpdate = (order) => {
    if (!order.customer?.phone) {
        alert('El cliente no tiene un número de teléfono registrado.');
        return;
    }
    const phone = order.customer.phone.replace(/[^0-9]/g, '');
    
    let message = '';

    if (order.status === 'Listo') {
        message += `¡Hola, ${order.customer.name}! 👋 Buenas noticias: tu pedido #${order.id} ya está listo en el taller. ✨\n\n`;
        message += `Datos importantes para tu retiro:\n`;
        message += `📍 Dirección: ${businessInfo.address || 'Nuestra sucursal'}\n`;
        message += `💳 Saldo pendiente: $${Math.round(order.totals?.pending || 0).toLocaleString('es-CL')}\n`;
        message += `🕒 Horario: Lunes a Sábado de 09:00 a 20:00 hrs\n\n`;
        message += `No olvides presentar tu comprobante (físico o digital) al momento de retirar. ¡Muchas gracias por confiar en nuestro trabajo! 😊`;
    } else if (order.status === 'Entregada') {
        const googleMapsLink = "[Link de Google Maps]"; // Placeholder
        const instagramLink = "[Link a Instagram/Redes Sociales]"; // Placeholder
        message += `¡Hola de nuevo, ${order.customer.name}! 👋 ✨\n\n`;
        message += `Nos alegra confirmar que tu pedido #${order.id} ya ha sido entregado. Esperamos que el resultado supere tus expectativas y que disfrutes tu prenda renovada.\n\n`;
        message += `Para nosotros, cada costura es un paso hacia un futuro más consciente y creativo. Tú ya eres parte de nuestro espíritu: ese que cree que lo que amas merece ser reparado, mejorado y lucido con orgullo. 🧵🚀\n\n`;
        message += `¿Nos ayudas a seguir creciendo?\n`;
        message += `🌟 Tu opinión vale mucho: Si quedaste conforme con nuestro trabajo, nos encantaría que nos regalaras un comentario positivo en nuestro Google Maps aquí: ${googleMapsLink}\n`;
        message += `📸 ¡Únete a la comunidad! Síguenos para ver tips de cuidado y procesos creativos: ${instagramLink}\n\n`;
        message += `Gracias por confiar en *${businessInfo.razonSocial || 'nosotros'}*. ¡Vuelve pronto, siempre será un gusto recibirte! 😊`;
    } else { // Mensaje para Ingresada, En Costura, etc.
        message += `¡Hola, ${order.customer.name}! 👋 Hemos ingresado con éxito tus prendas a nuestro taller. Aquí tienes el detalle de tu orden #${order.id}:\n\n`;
        message += `🧵 Servicios registrados:\n\n`;

        order.items.forEach(item => {
            const qtyText = item.quantity > 1 ? `${item.quantity}x ` : '';
            const desc = item.description ? item.description.replace(/\n/g, ', ') : 'Servicio general';
            message += `• ${qtyText}${item.name}: ${desc}\n`;
        });
        
        message += `\n📅 Fecha estimada de entrega: ${formatDeliveryDateTime(order.deliveryDate)}\n`;
        message += `💳 Total: $${Math.round(order.totals?.total || 0).toLocaleString('es-CL')}\n`;

        if (order.totals?.abono > 0) {
            message += `💰 Abono recibido: $${Math.round(order.totals.abono).toLocaleString('es-CL')}\n`;
        }
        if (order.totals?.pending > 0) {
            message += `📉 Saldo pendiente: $${Math.round(order.totals.pending).toLocaleString('es-CL')}\n`;
        }

        message += `\nPuedes seguir el estado de tu pedido con tu número de ticket. Te avisaremos por este mismo medio en cuanto todo esté impecable y listo para retirar. ✨\n\n`;
        message += `¡Gracias por elegirnos para cuidar tus prendas! 🧵😊`;
    }

    const encodedMessage = encodeURIComponent(message);
    const whatsappUrl = `https://wa.me/${phone}?text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
  };

  const handleDownloadPdf = (order) => {
    if (!order.pdfDataUri) {
        alert('No se encontró el PDF para esta orden.');
        return;
    }
    const link = document.createElement('a');
    link.href = order.pdfDataUri;
    link.download = `comprobante-${order.id}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSendEmail = (order) => {
    if (!order.customer?.email) {
      alert('El cliente no tiene un correo electrónico registrado.');
      return;
    }
    const subject = `Actualización de tu orden ✂️ - Folio ${order.id} - ${businessInfo.razonSocial}`;
    let body = '';

    if (order.status === 'Listo') {
        body += `¡Hola, ${order.customer.name}! 👋 Buenas noticias: tu pedido #${order.id} ya está listo en el taller. ✨\n\n`;
        body += `Datos importantes para tu retiro:\n`;
        body += `📍 Dirección: ${businessInfo.address || 'Nuestra sucursal'}\n`;
        body += `💳 Saldo pendiente: $${Math.round(order.totals?.pending || 0).toLocaleString('es-CL')}\n`;
        body += `🕒 Horario: Lunes a Sábado de 09:00 a 20:00 hrs\n\n`;
        body += `No olvides presentar tu comprobante (físico o digital) al momento de retirar. ¡Muchas gracias por confiar en nuestro trabajo! 😊`;
    } else if (order.status === 'Entregada') {
        const googleMapsLink = "[Link de Google Maps]"; // Placeholder
        const instagramLink = "[Link a Instagram/Redes Sociales]"; // Placeholder
        body += `¡Hola de nuevo, ${order.customer.name}! 👋 ✨\n\n`;
        body += `Nos alegra confirmar que tu pedido #${order.id} ya ha sido entregado. Esperamos que el resultado supere tus expectativas y que disfrutes tu prenda renovada.\n\n`;
        body += `Para nosotros, cada costura es un paso hacia un futuro más consciente y creativo. Tú ya eres parte de nuestro espíritu: ese que cree que lo que amas merece ser reparado, mejorado y lucido con orgullo. 🧵🚀\n\n`;
        body += `¿Nos ayudas a seguir creciendo?\n`;
        body += `🌟 Tu opinión vale mucho: Si quedaste conforme con nuestro trabajo, nos encantaría que nos regalaras un comentario positivo en nuestro Google Maps aquí: ${googleMapsLink}\n`;
        body += `📸 ¡Únete a la comunidad! Síguenos para ver tips de cuidado y procesos creativos: ${instagramLink}\n\n`;
        body += `Gracias por confiar en ${businessInfo.razonSocial || 'nosotros'}. ¡Vuelve pronto, siempre será un gusto recibirte! 😊`;
    } else { // Mensaje para Ingresada, En Costura, etc.
        body += `¡Hola, ${order.customer.name}! 👋 Hemos ingresado con éxito tus prendas a nuestro taller. Aquí tienes el detalle de tu orden #${order.id}:\n\n`;
        body += `🧵 Servicios registrados:\n\n`;
        
        order.items.forEach(item => {
            const qtyText = item.quantity > 1 ? `${item.quantity}x ` : '';
            const desc = item.description ? item.description.replace(/\n/g, ', ') : 'Servicio general';
            body += `• ${qtyText}${item.name}: ${desc}\n`;
        });
        
        body += `\n📅 Fecha estimada de entrega: ${formatDeliveryDateTime(order.deliveryDate)}\n`;
        body += `💳 Total: $${Math.round(order.totals?.total || 0).toLocaleString('es-CL')}\n`;

        if (order.totals?.abono > 0) {
            body += `💰 Abono recibido: $${Math.round(order.totals.abono).toLocaleString('es-CL')}\n`;
        }
        if (order.totals?.pending > 0) {
            body += `📉 Saldo pendiente: $${Math.round(order.totals.pending).toLocaleString('es-CL')}\n`;
        }

        body += `\nPuedes seguir el estado de tu pedido con tu número de ticket. Te avisaremos por este mismo medio en cuanto todo esté impecable y listo para retirar. ✨\n\n`;
        body += `¡Gracias por elegirnos para cuidar tus prendas! 🧵😊`;
    }

    const mailtoUrl = `mailto:${order.customer.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl);
    alert('Se abrirá tu cliente de correo. Si deseas, puedes adjuntar el comprobante PDF.');
  };

  const statusOptions = [
    { value: 'Ingresada', label: 'Ingresada', color: 'bg-blue-100 text-blue-800' },
    { value: 'En Costura', label: 'En Costura', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'Listo', label: 'Listo', color: 'bg-green-100 text-green-800' },
    { value: 'Entregada', label: 'Entregada', color: 'bg-gray-100 text-gray-800' },
  ];

  // --- Lógica del Tablero Dinámico ---
  const weekStart = getMonday(baseDate);
  const columns = [];
  const dayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  for (let i = 0; i < 6; i++) {
    const colDate = new Date(weekStart);
    colDate.setDate(weekStart.getDate() + i);
    columns.push({
      id: colDate.toISOString().split('T')[0],
      label: dayNames[i],
      dateObj: colDate
    });
  }

  const activeWorkOrders = workOrders.filter(o => o.status !== 'Entregada');
  const deliveredWorkOrders = workOrders.filter(o => o.status === 'Entregada');

  const groupedOrders = {};
  columns.forEach(col => groupedOrders[col.id] = []);

  activeWorkOrders.forEach(order => {
    if (!order.deliveryDate) return;
    const orderDateStr = order.deliveryDate.split('T')[0];
    if (groupedOrders[orderDateStr]) {
      groupedOrders[orderDateStr].push(order);
    }
  });

  Object.keys(groupedOrders).forEach(key => {
      groupedOrders[key].sort((a, b) => {
          const timeA = a.deliveryDate.split('T')[1] || '00:00';
          const timeB = b.deliveryDate.split('T')[1] || '00:00';
          return timeA.localeCompare(timeB);
      });
  });

  // --- Lógica de Arrastrar y Soltar (Drag & Drop) ---
  const handleDragStart = (e, order) => {
      setDraggedOrder(order);
      e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e, colDateStr) => {
      e.preventDefault();
      if (!draggedOrder) return;
      const currentOrderDateStr = draggedOrder.deliveryDate ? draggedOrder.deliveryDate.split('T')[0] : '';
      if (currentOrderDateStr === colDateStr) {
          setDraggedOrder(null);
          return;
      }

      let currentTime = '12:00';
      if (draggedOrder.deliveryDate && draggedOrder.deliveryDate.includes('T')) {
          currentTime = draggedOrder.deliveryDate.split('T')[1].substring(0, 5);
      }

      setRescheduleModal({ isOpen: true, order: draggedOrder, newDate: colDateStr, newTime: currentTime });
      setDraggedOrder(null);
  };

  const confirmReschedule = (e) => {
      e.preventDefault();
      const { order, newDate, newTime } = rescheduleModal;
      const fullDeliveryDate = `${newDate}T${newTime}`;
      
      setWorkOrders(prevOrders => prevOrders.map(o => o.id === order.id ? { ...o, deliveryDate: fullDeliveryDate } : o));
      setRescheduleModal({ isOpen: false, order: null, newDate: '', newTime: '' });
  };

  // --- Lógica del Historial ---
  const filteredDeliveredWorkOrders = deliveredWorkOrders.filter(order => {
      const fromDate = historyDateFilter.from ? new Date(historyDateFilter.from + 'T00:00:00') : null;
      const toDate = historyDateFilter.to ? new Date(historyDateFilter.to + 'T23:59:59') : null;
      const orderDate = new Date(order.dateDelivered || order.deliveryDate || order.dateCreated);
      if (fromDate && orderDate < fromDate) return false;
      if (toDate && orderDate > toDate) return false;
      return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h3 className="font-bold text-gray-800">Panorama Semanal de Entregas</h3>
            <p className="text-sm text-gray-500">Organiza y gestiona las órdenes de trabajo por fecha de entrega.</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => { const d = new Date(baseDate); d.setDate(d.getDate() - 7); setBaseDate(d); }} className="p-2 border rounded-lg hover:bg-gray-100 text-gray-600"><ChevronLeft size={20} /></button>
            <div className="flex items-center gap-2">
              <span className="font-bold text-gray-700 text-sm">Semana del {weekStart.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}</span>
              <input type="date" onChange={(e) => { if(e.target.value) setBaseDate(new Date(e.target.value + 'T12:00:00')); }} className="p-1.5 border rounded-md text-xs text-gray-600 bg-gray-50"/>
            </div>
            <button onClick={() => { const d = new Date(baseDate); d.setDate(d.getDate() + 7); setBaseDate(d); }} className="p-2 border rounded-lg hover:bg-gray-100 text-gray-600"><ChevronRight size={20} /></button>
          </div>
        </div>
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 xl:grid-cols-[70px_repeat(6,1fr)] gap-4 pb-4">
        <div className="hidden xl:block bg-gray-100 rounded-2xl p-2 space-y-4 border border-gray-200 shadow-sm text-center">
          <h4 className="font-bold text-gray-700 text-xs uppercase tracking-wider mb-4">Hora</h4>
          {Array.from({ length: 13 }, (_, i) => i + 8).map(hour => ( // 8:00 to 20:00
            <div key={hour} className="h-10 flex items-center justify-center text-xs text-gray-500">
              {String(hour).padStart(2, '0')}:00
            </div>
          ))}
        </div>

        {columns.map(col => (
          <div 
            key={col.id} 
            onDragOver={handleDragOver} 
            onDrop={(e) => handleDrop(e, col.id)}
            className="bg-gray-50 rounded-2xl p-2 md:p-3 space-y-3 border shadow-sm h-full min-h-[400px] transition-colors hover:bg-gray-100/50 flex flex-col"
          >
            <h4 className="font-bold text-gray-700 text-sm uppercase tracking-wider flex items-center justify-between px-1">
              <span>{col.label} <span className="font-normal text-gray-500 text-xs">- {col.dateObj.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit' })}</span></span>
              <span className="text-gray-500 font-normal text-xs">({groupedOrders[col.id].length})</span>
            </h4>
            {groupedOrders[col.id].length > 0 ? (
              groupedOrders[col.id].map(order => {
                const isUrgent = order.deliveryDate && order.deliveryDate.split('T')[0] === new Date().toISOString().split('T')[0] && order.status !== 'Listo';
                const isReady = order.status === 'Listo';
                
                // Nuevos colores por estado
                let cardBgColor = 'bg-gray-50';
                let cardBorderColor = 'border-gray-200';
                let badgeBg = 'bg-gray-200';
                let badgeText = 'text-gray-800';

                if (order.status === 'Ingresada') {
                  cardBgColor = 'bg-blue-50'; cardBorderColor = 'border-blue-200'; badgeBg = 'bg-blue-200'; badgeText = 'text-blue-800';
                } else if (order.status === 'En Costura') {
                  cardBgColor = 'bg-yellow-50'; cardBorderColor = 'border-yellow-200'; badgeBg = 'bg-yellow-200'; badgeText = 'text-yellow-800';
                } else if (order.status === 'Listo') {
                  cardBgColor = 'bg-green-50'; cardBorderColor = 'border-green-200'; badgeBg = 'bg-green-200'; badgeText = 'text-green-800';
                }

                return (
                  <div 
                    key={order.id} 
                    draggable 
                    onDragStart={(e) => handleDragStart(e, order)}
                    className={`relative group cursor-grab active:cursor-grabbing w-full`}
                  >
                    {/* Visible Card Content */}
                    <div className={`w-full p-3 rounded-xl border ${cardBorderColor} ${cardBgColor} shadow-sm`}>
                      <div className="flex justify-between items-start mb-2">
                        <span className={`text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md ${badgeBg} ${badgeText}`}>
                          {order.status}
                        </span>
                        {isUrgent && <AlertCircle size={14} className="text-red-500 flex-shrink-0" title="Entrega para HOY" />}
                      </div>
                      <p className="font-black text-gray-900 text-lg flex items-center gap-1 mb-1 tracking-tight">
                        <Hash size={14} className="text-gray-400" /> {order.id}
                      </p>
                      <p className="font-semibold text-gray-700 text-sm truncate">{order.customer.name}</p>
                      <p className="text-xs text-gray-500 truncate">{order.items[0].name}</p>
                    </div>

                    {/* Hover Detail Card */}
                    <div className={`absolute z-10 top-0 left-0 w-full p-4 rounded-xl border ${cardBorderColor} ${cardBgColor} shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200`}>
                      <div className="flex justify-between items-start mb-2">
                        <p className="font-bold text-gray-800 flex items-center gap-2">
                          <Hash size={14} /> {order.id}
                        </p>
                        {isUrgent && <AlertCircle size={16} className="text-red-500" title="Entrega para HOY" />}
                        {isReady && <CheckCircle size={16} className="text-green-500" title="Listo para Retiro" />}
                      </div>
                      <p className="font-semibold text-gray-700 flex items-center gap-2 mb-2">
                        <User size={14} /> {order.customer.name}
                      </p>
                      {order.deliveryDate && (
                        <div className="text-xs font-bold text-gray-500 flex items-center gap-1 mb-2">
                          <Clock size={12} />
                          ENTREGA: {formatDeliveryDateTime(order.deliveryDate)}
                        </div>
                      )}
                      <div className="space-y-2 text-xs text-gray-600 mb-3 border-t border-b py-2">
                        {order.items.map(item => (
                          <div key={item.cartId}>
                            <p className="font-bold text-gray-800">{item.name}</p>
                            {item.description && (
                              <p className="italic whitespace-pre-wrap mt-0.5 pl-2 border-l-2 border-gray-200 text-gray-500">
                                {item.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                      <div className="mt-auto pt-3 border-t">
                        {order.totals?.pending > 0 && (
                          <div className="mb-2 flex justify-between items-center text-xs bg-red-50 text-red-600 p-2 rounded-lg font-bold border border-red-100">
                            <span>Saldo Pendiente:</span>
                            <span>${order.totals.pending.toLocaleString('es-CL')}</span>
                          </div>
                        )}
                        <label className="text-xs font-bold text-gray-500 block mb-1">Estado:</label>
                        <select
                          value={order.status}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className={`w-full p-2 rounded-lg font-bold border-2 ${statusOptions.find(s => s.value === order.status)?.color || ''}`}
                        >
                          {statusOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                        </select>
                        <div className="flex items-center gap-1 mt-2 justify-end">
                          <button onClick={() => handleSendWhatsappUpdate(order)} disabled={!order.customer?.phone} title="Notificar por WhatsApp" className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-md disabled:opacity-30 disabled:cursor-not-allowed"><MessageSquare size={14} /></button>
                          <button onClick={() => handleDownloadPdf(order)} disabled={!order.pdfDataUri} title="Descargar PDF" className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-md disabled:opacity-30 disabled:cursor-not-allowed"><Download size={14} /></button>
                          <button onClick={() => handleSendEmail(order)} disabled={!order.customer?.email} title="Enviar por Email" className="p-1.5 text-gray-500 hover:bg-gray-200 rounded-md disabled:opacity-30 disabled:cursor-not-allowed"><Mail size={14} /></button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-6 text-gray-400 italic text-sm">No hay órdenes para este día</div>
            )}
          </div>
        ))}
      </div>

      {/* Historial de Entregados */}
      <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
        <button onClick={() => setShowHistory(!showHistory)} className="w-full p-4 flex justify-between items-center hover:bg-gray-50">
          <div className="flex items-center gap-4">
            <h3 className="font-bold text-gray-800">Historial de Órdenes Entregadas ({filteredDeliveredWorkOrders.length})</h3>
            <div className="flex items-center gap-2 text-sm no-print" onClick={(e) => e.stopPropagation()}>
                <label className="font-bold text-gray-600 hidden md:block">Desde:</label>
                <input type="date" value={historyDateFilter.from} onChange={(e) => setHistoryDateFilter({...historyDateFilter, from: e.target.value})} className="p-1 border rounded-md text-xs bg-white"/>
                <label className="font-bold text-gray-600 hidden md:block">Hasta:</label>
                <input type="date" value={historyDateFilter.to} onChange={(e) => setHistoryDateFilter({...historyDateFilter, to: e.target.value})} className="p-1 border rounded-md text-xs bg-white"/>
            </div>
          </div>
          {showHistory ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
        </button>
        {showHistory && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Folio / Cliente</th>
                  <th className="px-4 py-3">Detalle de Servicios</th>
                  <th className="px-4 py-3 text-right">Monto</th>
                  <th className="px-4 py-3">Fechas</th>
                  <th className="px-4 py-3 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredDeliveredWorkOrders.map(order => (
                  <tr key={order.id} className="border-t">
                    <td className="px-4 py-3 align-top">
                      <p className="font-mono text-xs text-gray-400">{order.id}</p>
                      <p className="font-bold text-gray-800">{order.customer.name}</p>
                      <p className="text-gray-500">{order.customer.phone || 'N/A'}</p>
                      <p className="text-gray-500 truncate max-w-xs">{order.customer.email || 'N/A'}</p>
                      <p className="text-gray-500 truncate max-w-xs">{order.customer.address || 'N/A'}{order.customer.comuna ? `, ${order.customer.comuna}` : ''}</p>
                      <p className="text-xs text-gray-400 mt-1">Contacto: <span className="font-semibold">{order.customer.contactMethod}</span></p>
                    </td>
                    <td className="px-4 py-3 align-top">
                      {order.items.map(item => (
                        <div key={item.cartId} className="mb-2 last:mb-0">
                          <p className="font-semibold text-gray-700">{item.name}</p>
                          <p className="text-gray-500 text-xs">{item.category} / {item.subcategory}</p>
                          {item.description && (
                            <p className="italic whitespace-pre-wrap text-gray-500 text-xs mt-1 pl-2 border-l-2 border-gray-200">
                              {item.description}
                            </p>
                          )}
                        </div>
                      ))}
                    </td>
                    <td className="px-4 py-3 text-right align-top font-bold text-brand-primary">${order.totals.total.toLocaleString('es-CL')}</td>
                    <td className="px-4 py-3 align-top text-xs text-gray-500 space-y-1">
                      <p><b>Ingreso:</b> {new Date(order.dateCreated).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' })}</p>
                      <p><b>Entrega:</b> {order.dateDelivered ? new Date(order.dateDelivered).toLocaleString('es-ES', { day: 'numeric', month: 'short', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : 'N/A'}</p>
                    </td>
                    <td className="px-4 py-3 align-top text-center">
                      <button
                        onClick={() => handleWarrantyReturn(order.id)}
                        className="bg-orange-100 text-orange-600 font-bold text-xs px-3 py-2 rounded-lg hover:bg-orange-200 transition-colors flex items-center gap-1.5"
                      >
                        <RotateCcw size={14} />
                        Garantía
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal para reubicar tarjeta */}
      <Modal isOpen={rescheduleModal.isOpen} onClose={() => setRescheduleModal({...rescheduleModal, isOpen: false})} title="Reprogramar Entrega">
        <form onSubmit={confirmReschedule} className="space-y-4">
            <p className="text-sm text-gray-600">Estás a punto de reubicar la orden <b>{rescheduleModal.order?.id}</b> de <b>{rescheduleModal.order?.customer.name}</b>.</p>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-sm font-bold text-gray-600 block mb-1">Nueva Fecha</label>
                    <input type="date" value={rescheduleModal.newDate} onChange={(e) => setRescheduleModal({...rescheduleModal, newDate: e.target.value})} className="w-full p-2 border rounded-lg" required/>
                </div>
                <div>
                    <label className="text-sm font-bold text-gray-600 block mb-1">Nuevo Horario Estimado</label>
                    <select value={rescheduleModal.newTime} onChange={(e) => setRescheduleModal({...rescheduleModal, newTime: e.target.value})} className="w-full p-2 border rounded-lg bg-white" required>
                        <option value="">Seleccionar...</option>
                        {Array.from({ length: 13 }, (_, i) => i + 8).map(hour => {
                            const timeString = `${String(hour).padStart(2, '0')}:00`;
                            return <option key={timeString} value={timeString}>{timeString}</option>;
                        })}
                    </select>
                </div>
            </div>
            <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">Confirmar Nueva Ubicación</button>
        </form>
      </Modal>

      {/* Modal para cobrar saldo pendiente */}
      <Modal isOpen={paymentModal.isOpen} onClose={() => setPaymentModal({...paymentModal, isOpen: false})} title="Cobrar Saldo Pendiente">
        <form onSubmit={handleConfirmPaymentAndDelivery} className="space-y-4">
          <div className="bg-gray-50 p-4 rounded-xl border space-y-2 mb-4">
            <p className="text-sm text-gray-500 text-center">Monto restante por cobrar:</p>
            <h3 className="text-4xl font-black text-center text-brand-primary">${paymentModal.order?.totals?.pending?.toLocaleString('es-CL')}</h3>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-2">Medio de Pago</label>
            <select 
              value={paymentModal.method} 
              onChange={(e) => setPaymentModal({...paymentModal, method: e.target.value})} 
              className="w-full p-3 border rounded-xl bg-white font-bold text-brand-primary focus:ring-2 focus:ring-brand-primary outline-none"
              required
            >
              <option value="Efectivo">Efectivo (Ingresa al Cajón)</option>
              <option value="Débito">Débito</option>
              <option value="Crédito">Crédito</option>
              <option value="Transferencia">Transferencia</option>
            </select>
          </div>
          <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-xl hover:brightness-90 transition-all shadow-md mt-4">
            Confirmar Pago y Entregar
          </button>
        </form>
      </Modal>
    </div>
  );
};