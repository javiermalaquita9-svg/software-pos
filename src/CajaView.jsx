import React, { useState, useMemo } from 'react';
import { Lock, Unlock, User, Clock, ArrowDown, ArrowUp, FileText, DollarSign, CreditCard, Smartphone, Edit2, Trash2 } from 'lucide-react';
import { Modal } from './Modal';

export const CajaView = ({ cashSessions, setCashSessions, team, salesHistory, transactions = [], setTransactions, financeCategories }) => {
  const [isOpeningModalOpen, setOpeningModalOpen] = useState(false);
  const [isClosingModalOpen, setClosingModalOpen] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState(team[0]?.id || '');
  const [initialAmount, setInitialAmount] = useState(0);
  
  const [realBalances, setRealBalances] = useState({
    efectivo: '', debito: '', credito: '', transferencia: ''
  });

  // Transacciones Rápidas
  const [isTransactionModalOpen, setTransactionModalOpen] = useState(false);
  const [transactionType, setTransactionType] = useState('ingreso');
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [editingTransactionId, setEditingTransactionId] = useState(null);

  const currentSession = useMemo(() => cashSessions.find(s => s.status === 'open'), [cashSessions]);
  const isCashRegisterOpen = !!currentSession;

  const sessionTransactions = useMemo(() => {
    if (!currentSession) return [];
    return transactions.filter(t => new Date(t.date) >= new Date(currentSession.openTime));
  }, [currentSession, transactions]);

  const totals = useMemo(() => {
    let efectivo = currentSession ? currentSession.initialAmount : 0;
    let debito = 0;
    let credito = 0;
    let transferencia = 0;

    sessionTransactions.forEach(t => {
        if (t.type === 'ingreso') {
            if (t.detail === 'Débito') debito += t.amount;
            else if (t.detail === 'Crédito') credito += t.amount;
            else if (t.detail === 'Transferencia') transferencia += t.amount;
            else efectivo += t.amount; // Todo lo demás y Efectivo se suma a la caja física
        } else if (t.type === 'egreso') {
            efectivo -= t.amount; // Las salidas siempre afectan al cajón de efectivo
        }
    });

    return { efectivo, debito, credito, transferencia };
  }, [currentSession, sessionTransactions]);

  const movements = useMemo(() => {
    if (!currentSession) return [];
    const moves = [];
    
    // Movimiento Inicial (Ficticio para la UI)
    moves.push({ 
      id: 'init', type: 'ingreso', description: 'Fondo de Caja (Apertura)', 
      amount: currentSession.initialAmount, date: new Date(currentSession.openTime) 
    });
    
    sessionTransactions.forEach(t => moves.push({ 
      id: t.id, type: t.type, description: t.description, 
      amount: t.amount, date: new Date(t.date) 
    }));
    
    return moves.sort((a, b) => b.date - a.date);
  }, [currentSession, sessionTransactions]);

  // Handlers

  const prepareAndOpenCashRegister = () => {
    const lastClosedSession = cashSessions.filter(s => s.status === 'closed').sort((a, b) => new Date(b.closeTime) - new Date(a.closeTime))[0];
    setInitialAmount(lastClosedSession ? lastClosedSession.finalAmount : 0);
    setOpeningModalOpen(true);
  };

  const handleOpenRegister = (e) => {
    e.preventDefault();
    const newSession = {
      id: crypto.randomUUID(),
      status: 'open',
      openedBy: team.find(t => t.id === selectedTeamMember)?.name || 'Desconocido',
      openTime: new Date(),
      initialAmount: initialAmount,
    };
    setCashSessions([newSession, ...cashSessions]);
    setOpeningModalOpen(false);
  };

  const handleCloseRegister = (e) => {
    e.preventDefault();
    
    const getVal = (val) => parseFloat(String(val).replace(/\./g, '')) || 0;
    const rEfectivo = getVal(realBalances.efectivo);
    
    const diffEfectivo = rEfectivo - totals.efectivo;

    const updatedSessions = cashSessions.map(s => 
      s.id === currentSession.id 
        ? { ...s, status: 'closed', closeTime: new Date(), finalAmount: rEfectivo, difference: diffEfectivo } 
        : s
    );
    setCashSessions(updatedSessions);
    setRealBalances({ efectivo: '', debito: '', credito: '', transferencia: '' });
    setClosingModalOpen(false);
  };

  const handleTransactionSubmit = (e) => {
    e.preventDefault();
    const numericAmount = parseInt(amount.replace(/\D/g, ''), 10) || 0;
    if (numericAmount <= 0) return alert('Ingrese un monto válido.');
    
    setTransactions([{ 
      id: crypto.randomUUID(), 
      type: transactionType, 
      amount: numericAmount, 
      description, 
      detail: 'Efectivo', // Entradas o Salidas rápidas son siempre en efectivo 
      date: new Date() 
    }, ...transactions]);
    
    setTransactionModalOpen(false);
    setAmount('');
    setDescription('');
  };

  const formatAmountInput = (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const number = parseInt(rawValue, 10);
    setAmount(isNaN(number) ? '' : number.toLocaleString('es-ES'));
  };

  const renderClosingRow = (label, expected, key) => {
    const rawVal = realBalances[key];
    const realVal = parseFloat(String(rawVal).replace(/\./g, '')) || 0;
    const diff = realVal - expected;
    return (
      <tr className="border-b last:border-0 hover:bg-gray-50 transition-colors">
        <td className="py-4 px-2 font-bold text-gray-700">{label}</td>
        <td className="py-4 px-2 text-right font-mono text-gray-500">${expected.toLocaleString('es-CL')}</td>
        <td className="py-4 px-2 text-right">
          <input 
            type="text" 
            value={rawVal} 
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '');
              setRealBalances(prev => ({ ...prev, [key]: val ? parseInt(val, 10).toLocaleString('es-ES') : '' }));
            }}
            className="w-full max-w-[120px] p-2 border rounded-lg text-right font-bold focus:ring-2 focus:ring-brand-primary outline-none bg-gray-50 focus:bg-white"
            placeholder="0"
          />
        </td>
        <td className={`py-4 px-2 text-right font-bold font-mono ${diff < 0 ? 'text-red-500' : diff > 0 ? 'text-green-500' : 'text-gray-400'}`}>
          {diff > 0 ? '+' : ''}{diff.toLocaleString('es-CL')}
        </td>
      </tr>
    );
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Cabecera Central */}
      <div className="bg-white p-8 rounded-3xl border shadow-sm text-center relative overflow-hidden">
        {isCashRegisterOpen ? (
          <>
            <div className="absolute top-0 left-0 w-full h-2 bg-green-500"></div>
            <div className="flex items-center justify-center gap-2 text-green-600 mb-2">
              <Unlock size={20} />
              <span className="font-bold tracking-widest uppercase text-sm">Caja Abierta</span>
            </div>
            <p className="text-gray-500 font-medium mb-1 uppercase tracking-widest text-xs">Efectivo Físico Esperado</p>
            <h1 className="text-6xl md:text-7xl font-black text-gray-900 tracking-tighter mb-10">
              ${totals.efectivo.toLocaleString('es-CL')}
            </h1>

            {/* Panel de Control Diario (Tarjetas de Métodos) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10 text-left">
              <div className="bg-gray-50 p-4 rounded-2xl border flex flex-col justify-between">
                <p className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-1.5"><DollarSign size={14}/> Efectivo</p>
                <p className="text-xl font-black text-gray-800">${totals.efectivo.toLocaleString('es-CL')}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl border flex flex-col justify-between">
                <p className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-1.5"><CreditCard size={14}/> Débito</p>
                <p className="text-xl font-black text-gray-800">${totals.debito.toLocaleString('es-CL')}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl border flex flex-col justify-between">
                <p className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-1.5"><CreditCard size={14}/> Crédito</p>
                <p className="text-xl font-black text-gray-800">${totals.credito.toLocaleString('es-CL')}</p>
              </div>
              <div className="bg-gray-50 p-4 rounded-2xl border flex flex-col justify-between">
                <p className="text-xs font-bold text-gray-500 mb-1 flex items-center gap-1.5"><Smartphone size={14}/> Transf.</p>
                <p className="text-xl font-black text-gray-800">${totals.transferencia.toLocaleString('es-CL')}</p>
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row gap-4 justify-center mt-6 pt-6 border-t">
              <button 
                onClick={() => { setEditingTransactionId(null); setAmount(''); setDescription(''); setTransactionType('ingreso'); setTransactionModalOpen(true); }}
                className="flex-1 flex items-center justify-center gap-2 bg-green-50 hover:bg-green-100 text-green-700 border border-green-200 font-bold px-6 py-3 rounded-2xl transition-all"
              >
                <ArrowUp size={20} /> Entrada
              </button>
              <button 
                onClick={() => { setEditingTransactionId(null); setAmount(''); setDescription(''); setTransactionType('egreso'); setTransactionModalOpen(true); }}
                className="flex-1 flex items-center justify-center gap-2 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 font-bold px-6 py-3 rounded-2xl transition-all"
              >
                <ArrowDown size={20} /> Salida
              </button>
              <button onClick={() => setClosingModalOpen(true)} className="flex-1 flex items-center justify-center gap-2 bg-brand-primary text-white hover:brightness-90 font-bold px-6 py-3 rounded-2xl transition-all shadow-md">
                <Lock size={20} /> Cierre de Caja
              </button>
            </div>

            <div className="mt-6 flex justify-center items-center gap-4 text-sm text-gray-500">
              <div className="flex items-center gap-2"><User size={16}/> {currentSession.openedBy}</div>
              <span>•</span>
              <div className="flex items-center gap-2"><Clock size={16}/> {new Date(currentSession.openTime).toLocaleTimeString('es-ES', {hour: '2-digit', minute:'2-digit'})}</div>
            </div>
          </>
        ) : (
          <>
            <div className="absolute top-0 left-0 w-full h-2 bg-red-500"></div>
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-6">
                <Lock size={40} />
              </div>
              <h2 className="text-3xl font-black text-gray-800 mb-2">Caja Cerrada</h2>
              <p className="text-gray-500 mb-8 max-w-md">Para registrar ventas o movimientos de dinero, primero debes realizar la apertura de caja del día.</p>
              <button 
                onClick={prepareAndOpenCashRegister}
                className="bg-brand-primary hover:brightness-90 text-white font-black text-xl px-12 py-5 rounded-2xl transition-all shadow-lg flex items-center gap-3"
              >
                <Unlock size={24} /> Abrir Caja Ahora
              </button>
            </div>
          </>
        )}
      </div>

      {/* Historial Rápido (Solo si está abierta) */}
      {isCashRegisterOpen && (
        <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
          <div className="p-6 border-b bg-gray-50/50 flex items-center gap-3">
            <FileText className="text-gray-400" size={20} />
            <h3 className="font-bold text-gray-800 text-lg">Movimientos del Día</h3>
          </div>
          <div className="divide-y">
            {movements.length > 0 ? movements.map((m) => (
              <div key={m.id} className="p-4 md:px-6 flex items-center justify-between hover:bg-gray-50 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${m.type === 'ingreso' ? 'bg-green-100 text-green-600' : 'bg-red-100 text-red-600'}`}>
                    {m.type === 'ingreso' ? <ArrowUp size={20} /> : <ArrowDown size={20} />}
                  </div>
                  <div>
                    <p className="font-bold text-gray-800">{m.description}</p>
                    <p className="text-xs text-gray-500">{m.date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`font-black text-lg ${m.type === 'ingreso' ? 'text-green-600' : 'text-red-500'}`}>
                    {m.type === 'ingreso' ? '+' : '-'}${m.amount.toLocaleString('es-CL')}
                  </span>
                  {m.id !== 'init' && !m.description?.startsWith('Venta de servicios') && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button 
                        onClick={() => { setEditingTransactionId(m.id); setTransactionType(m.type); setAmount(m.amount.toLocaleString('es-ES')); setDescription(m.description); setTransactionModalOpen(true); }}
                        className="p-1.5 text-gray-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-colors" title="Editar"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button onClick={() => handleDeleteTransaction(m.id)} className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-100 rounded-lg transition-colors" title="Eliminar">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )) : (
              <p className="p-8 text-center text-gray-400 italic">No hay movimientos registrados en esta sesión.</p>
            )}
          </div>
        </div>
      )}

      {/* Modales */}
      <Modal isOpen={isOpeningModalOpen} onClose={() => setOpeningModalOpen(false)} title="Abrir Caja">
        <form onSubmit={handleOpenRegister} className="space-y-6">
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-2">¿Quién abre la caja?</label>
            <select value={selectedTeamMember} onChange={e => setSelectedTeamMember(e.target.value)} className="w-full p-3 border rounded-xl bg-gray-50 font-medium">
              {team.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-2">Fondo de Caja en Efectivo</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-lg">$</span>
              <input 
                type="text" 
                value={initialAmount.toLocaleString('es-ES')} 
                onChange={(e) => {
                  const raw = e.target.value.replace(/\D/g, '');
                  setInitialAmount(raw ? parseInt(raw, 10) : 0);
                }}
                className="w-full pl-8 p-3 border rounded-xl text-lg font-black text-gray-800" 
              />
            </div>
            <p className="text-xs text-gray-500 mt-2">Monto en billetes/monedas exacto para iniciar el día.</p>
          </div>
          <button type="submit" className="w-full bg-brand-primary text-white font-black text-lg py-4 rounded-xl hover:brightness-90 transition-all shadow-md">
            Confirmar Apertura
          </button>
        </form>
      </Modal>

      <Modal isOpen={isTransactionModalOpen} onClose={() => { setTransactionModalOpen(false); setEditingTransactionId(null); setAmount(''); setDescription(''); }} title={editingTransactionId ? 'Editar Movimiento' : (transactionType === 'ingreso' ? 'Entrada de Efectivo' : 'Salida de Efectivo')}>
        <form onSubmit={handleTransactionSubmit} className="space-y-6">
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-2">Monto Físico ($)</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-bold text-xl">$</span>
              <input 
                type="text" 
                value={amount} 
                onChange={formatAmountInput} 
                placeholder="0" 
                className="w-full pl-8 p-4 border rounded-xl font-black text-3xl text-gray-800 focus:ring-2 focus:ring-brand-primary outline-none" 
                required 
                autoFocus 
              />
            </div>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-2">Descripción (Motivo)</label>
            <input 
              type="text" 
              list="finance-categories-list"
              value={description} 
              onChange={e => setDescription(e.target.value)} 
              placeholder={transactionType === 'ingreso' ? "Ej: Abono de cliente, Cambio sencillo..." : "Ej: Compra de agujas, Insumos de limpieza..."} 
              className="w-full p-3 border rounded-xl text-gray-800 font-medium" 
              required 
            />
            <datalist id="finance-categories-list">
              {(transactionType === 'ingreso' ? financeCategories?.ingresos : financeCategories?.egresos)?.map(cat => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>
          <button type="submit" className={`w-full text-white font-black text-lg py-4 rounded-xl transition-all shadow-md ${transactionType === 'ingreso' ? 'bg-green-500 hover:bg-green-600' : 'bg-red-500 hover:bg-red-600'}`}>
            {editingTransactionId ? 'Guardar Cambios' : `Anotar ${transactionType === 'ingreso' ? 'Ingreso' : 'Egreso'}`}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isClosingModalOpen} onClose={() => setClosingModalOpen(false)} title="Cierre de Caja">
        <form onSubmit={handleCloseRegister} className="space-y-4">
          <p className="text-sm text-gray-600 mb-2">Compara los montos esperados con los reales y anota las diferencias si las hay.</p>
          
          <div className="overflow-x-auto border rounded-xl border-gray-200">
            <table className="w-full text-sm text-left border-collapse bg-white">
              <thead className="bg-gray-50 border-b text-gray-500">
                <tr>
                  <th className="py-3 px-2 font-bold uppercase tracking-wider text-xs">Método</th>
                  <th className="py-3 px-2 text-right font-bold uppercase tracking-wider text-xs">Esperado</th>
                  <th className="py-3 px-2 text-right font-bold uppercase tracking-wider text-xs w-32">Monto Real</th>
                  <th className="py-3 px-2 text-right font-bold uppercase tracking-wider text-xs">Dif.</th>
                </tr>
              </thead>
              <tbody>
                {renderClosingRow('Efectivo', totals.efectivo, 'efectivo')}
                {renderClosingRow('Débito', totals.debito, 'debito')}
                {renderClosingRow('Crédito', totals.credito, 'credito')}
                {renderClosingRow('Transferencia', totals.transferencia, 'transferencia')}
              </tbody>
            </table>
          </div>

          <button type="submit" className="w-full bg-brand-primary text-white font-black text-lg py-4 rounded-xl hover:brightness-90 transition-all shadow-md mt-4">
            Guardar Cierre de Caja
          </button>
        </form>
      </Modal>
    </div>
  );
};