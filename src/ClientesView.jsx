import React, { useState, useRef } from 'react';
import { UserPlus, Search, Phone, Mail, MapPin, Share2, LayoutGrid, List, FileSpreadsheet, Upload, Download } from 'lucide-react';
import { Modal } from './Modal';

export const ClientesView = ({ customers, setCustomers }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const importInputRef = useRef(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    address: '',
    comuna: '',
    phone: '',
    email: '',
    contactMethod: 'Instagram'
  });

  const contactOptions = ["Instagram", "Facebook", "Google Maps", "TikTok", "Recomendación"];

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewCustomer(prev => ({ ...prev, [name]: value }));
  };

  const handleAddCustomer = (e) => {
    e.preventDefault();
    const customerToAdd = {
      id: crypto.randomUUID(),
      ...newCustomer
    };
    setCustomers(prev => [customerToAdd, ...prev]);
    setIsModalOpen(false);
    setNewCustomer({ name: '', address: '', comuna: '', phone: '', email: '', contactMethod: 'Instagram' });
  };

  const handleDownloadTemplate = () => {
    const headers = "name,address,comuna,phone,email,contactMethod";
    const blob = new Blob([headers], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "plantilla_clientes.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = () => {
    const headers = ["name", "address", "comuna", "phone", "email", "contactMethod"];
    const csvRows = [headers.join(',')];

    customers.forEach(customer => {
      const values = headers.map(header => {
        const value = customer[header] || '';
        const escaped = ('' + value).replace(/"/g, '""');
        return `"${escaped}"`;
      });
      csvRows.push(values.join(','));
    });

    const csvString = csvRows.join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "export_clientes.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target.result;
      const rows = text.split('\n').filter(row => row.trim() !== '');
      const headers = rows[0].split(',').map(h => h.trim().replace(/"/g, ''));
      const newCustomers = rows.slice(1).map(row => {
        const values = row.split(',').map(v => v.trim().replace(/"/g, ''));
        const customer = headers.reduce((obj, header, index) => ({ ...obj, [header]: values[index] }), {});
        return { ...customer, id: crypto.randomUUID() };
      });
      setCustomers(prev => [...prev, ...newCustomers]);
      alert(`${newCustomers.length} clientes importados con éxito.`);
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const filteredCustomers = customers.filter(customer => {
    const term = searchTerm.toLowerCase();
    return customer.name.toLowerCase().includes(term) ||
           (customer.phone && customer.phone.includes(term)) ||
           (customer.address && customer.address.toLowerCase().includes(term)) ||
           (customer.comuna && customer.comuna.toLowerCase().includes(term));
  });

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <h3 className="font-bold text-gray-800">Gestión de Clientes</h3>
            <div className="flex items-center border rounded-lg p-0.5 bg-gray-100">
              <button onClick={() => setViewMode('cards')} className={`p-1.5 rounded-md ${viewMode === 'cards' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>
                <LayoutGrid size={18} />
              </button>
              <button onClick={() => setViewMode('table')} className={`p-1.5 rounded-md ${viewMode === 'table' ? 'bg-white shadow-sm' : 'text-gray-500'}`}>
                <List size={18} />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
              <input
                type="text"
                placeholder="Buscar cliente..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 pl-10 pr-4 py-2 border rounded-xl"
              />
            </div>
            <div className="flex items-center gap-2 border-l pl-2 ml-2">
              <button onClick={handleDownloadTemplate} title="Descargar Plantilla" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all">
                <FileSpreadsheet size={16} />
              </button>
              <button onClick={() => importInputRef.current.click()} title="Importar Clientes" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all">
                <Upload size={16} />
              </button>
              <input type="file" ref={importInputRef} onChange={handleImport} accept=".csv" className="hidden" />
              <button onClick={handleExport} title="Exportar Clientes" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all">
                <Download size={16} />
              </button>
            </div>
            <button
              onClick={() => setIsModalOpen(true)}
              className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all"
            >
              <UserPlus size={16} />
              Nuevo Cliente
            </button>
          </div>
        </div>
      </div>

      {viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCustomers.map(customer => (
            <div key={customer.id} className="bg-white p-5 rounded-2xl border shadow-sm space-y-3">
              <p className="font-black text-lg text-gray-800">{customer.name}</p>
              <div className="text-sm space-y-2 text-gray-600">
                {customer.phone && <p className="flex items-center gap-2"><Phone size={14} /> {customer.phone}</p>}
                {customer.email && <p className="flex items-center gap-2"><Mail size={14} /> {customer.email}</p>}
                {customer.address && <p className="flex items-center gap-2"><MapPin size={14} /> {customer.address}{customer.comuna ? `, ${customer.comuna}` : ''}</p>}
                {customer.contactMethod && <p className="flex items-center gap-2"><Share2 size={14} /> Contactado por: <span className="font-bold text-brand-primary">{customer.contactMethod}</span></p>}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                <tr>
                  <th className="px-6 py-3">Nombre</th>
                  <th className="px-6 py-3">Contacto</th>
                  <th className="px-6 py-3">Dirección</th>
                  <th className="px-6 py-3">Medio de Contacto</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map(customer => (
                  <tr key={customer.id} className="border-b hover:bg-gray-50">
                    <td className="px-6 py-4 font-bold text-gray-800">{customer.name}</td>
                    <td className="px-6 py-4 text-gray-600">{customer.phone}<br/>{customer.email}</td>
                    <td className="px-6 py-4 text-gray-600">{customer.address}{customer.comuna ? `, ${customer.comuna}` : ''}</td>
                    <td className="px-6 py-4 text-gray-600"><span className="font-bold text-brand-primary bg-brand-primary/10 px-2 py-1 rounded-md">{customer.contactMethod}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Crear Nuevo Cliente">
        <form onSubmit={handleAddCustomer} className="space-y-4">
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Nombre Completo</label>
            <input type="text" name="name" value={newCustomer.name} onChange={handleInputChange} className="w-full p-2 border rounded-lg" required />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Dirección</label>
            <input type="text" name="address" value={newCustomer.address} onChange={handleInputChange} className="w-full p-2 border rounded-lg" />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Comuna</label>
            <input type="text" name="comuna" value={newCustomer.comuna} onChange={handleInputChange} className="w-full p-2 border rounded-lg" />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Teléfono</label>
            <input type="tel" name="phone" value={newCustomer.phone} onChange={handleInputChange} className="w-full p-2 border rounded-lg" required />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Correo Electrónico</label>
            <input type="email" name="email" value={newCustomer.email} onChange={handleInputChange} className="w-full p-2 border rounded-lg" />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Medio de Contacto</label>
            <select name="contactMethod" value={newCustomer.contactMethod} onChange={handleInputChange} className="w-full p-2 border rounded-lg bg-white">
              {contactOptions.map(option => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">
            Guardar Cliente
          </button>
        </form>
      </Modal>
    </div>
  );
};