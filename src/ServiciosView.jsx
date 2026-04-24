import React, { useState, useMemo, useRef } from 'react';
import { PlusCircle, Percent, Search, LayoutGrid, List, FileSpreadsheet, Upload, Download } from 'lucide-react';
import * as icons from 'lucide-react';
import { Modal } from './Modal';
import { IconPicker } from './IconPicker';

export const ServiciosView = ({ services, setServices, categories, setCategories }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' or 'table'
  const importInputRef = useRef(null);
  const [ivaIncluded, setIvaIncluded] = useState(true);
  const [newService, setNewService] = useState({
    category: categories[0]?.name || '',
    subcategory: '',
    name: '',
    id: '', // Código identificador
    price: '',
    icon: 'Scissors'
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ ...prev, [name]: value }));
  };

  const handlePriceChange = (e) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const numberValue = rawValue === '' ? '' : parseInt(rawValue, 10);
    setNewService(prev => ({ ...prev, price: numberValue }));
  };
  
  const handleCategoryChange = (e) => {
    const { name, value } = e.target;
    setNewService(prev => ({ 
      ...prev, 
      [name]: value,
      subcategory: '' // Resetea la subcategoría cuando la principal cambia
    }));
  };

  const handleAddService = (e) => {
    e.preventDefault();
    const basePrice = newService.price || 0;
    const finalPrice = ivaIncluded ? Math.round(basePrice * 1.19) : basePrice;
    
    const finalCategory = newService.category.trim();
    const finalSubcategory = newService.subcategory.trim();

    const serviceToAdd = {
      ...newService,
      category: finalCategory,
      subcategory: finalSubcategory,
      price: finalPrice,
      icon: newService.icon || 'Package'
    };

    if (!serviceToAdd.id || !serviceToAdd.name || !serviceToAdd.price || !finalCategory || !finalSubcategory) {
        alert("Por favor, complete todos los campos del servicio.");
        return;
    }

    // Lógica para agregar/actualizar categorías y subcategorías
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
    setIsModalOpen(false);
  };

  const openNewServiceModal = () => {
    const nextIdNumber = services.length + 1;
    const suggestedId = `srv-${String(nextIdNumber).padStart(5, '0')}`;
    setIvaIncluded(true);
    setNewService({
      category: categories[0]?.name || '',
      subcategory: '',
      name: '',
      id: suggestedId,
      price: '',
      icon: 'Scissors'
    });
    setIsModalOpen(true);
  };

  const handleDownloadTemplate = () => {
    const headers = "id,name,price,category,subcategory";
    const blob = new Blob([headers], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", "plantilla_servicios.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExport = () => {
    const headers = ["id", "name", "price", "category", "subcategory"];
    const csvRows = [headers.join(',')];
    services.forEach(service => {
      const values = headers.map(header => `"${(service[header] || '').toString().replace(/"/g, '""')}"`);
      csvRows.push(values.join(','));
    });
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", "export_servicios.csv");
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
      const rows = text.split('\n').slice(1).filter(row => row.trim());
      const newServices = rows.map(row => {
        const [id, name, price, category, subcategory] = row.split(',').map(v => v.trim().replace(/"/g, ''));
        return { id, name, price: parseFloat(price) || 0, category, subcategory };
      });
      const uniqueNewServices = newServices.filter(ns => !services.some(s => s.id === ns.id));
      setServices(prev => [...prev, ...uniqueNewServices].sort((a, b) => a.category.localeCompare(b.category)));
      alert(`${uniqueNewServices.length} nuevos servicios importados con éxito.`);
    };
    reader.readAsText(file);
    e.target.value = null;
  };

  const availableSubcategories = useMemo(() => {
    const selectedCategory = categories.find(c => c.name === newService.category);
    return selectedCategory ? selectedCategory.subcategories : [];
  }, [newService.category, categories]);

  const filteredServices = useMemo(() => {
    const term = searchTerm.toLowerCase();
    if (!term) return services;
    return services.filter(service =>
      service.name.toLowerCase().includes(term) ||
      service.id.toLowerCase().includes(term) ||
      (service.category && service.category.toLowerCase().includes(term)) ||
      (service.subcategory && service.subcategory.toLowerCase().includes(term))
    );
  }, [services, searchTerm]);

  const servicesByCategory = useMemo(() => {
    return filteredServices.reduce((acc, service) => {
      const category = service.category || 'Sin Categoría';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(service);
      return acc;
    }, {});
  }, [filteredServices]);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border shadow-sm">
        <div className="flex justify-between items-center flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <h3 className="font-bold text-gray-800">Gestión de Servicios</h3>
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
                placeholder="Buscar servicio..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full md:w-64 pl-10 pr-4 py-2 border rounded-xl"
              />
            </div>
            <div className="flex items-center gap-2 border-l pl-2 ml-2">
              <button onClick={handleDownloadTemplate} title="Descargar Plantilla" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all"><FileSpreadsheet size={16} /></button>
              <button onClick={() => importInputRef.current.click()} title="Importar Servicios" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all"><Upload size={16} /></button>
              <input type="file" ref={importInputRef} onChange={handleImport} accept=".csv" className="hidden" />
              <button onClick={handleExport} title="Exportar Servicios" className="p-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all"><Download size={16} /></button>
            </div>
          </div>
          <button
            onClick={openNewServiceModal}
            className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all"
          >
            <PlusCircle size={16} />
            Nuevo Servicio
          </button>
        </div>
      </div>

      {viewMode === 'cards' ? (
        <div className="space-y-8">
          {Object.entries(servicesByCategory).map(([category, serviceList]) => (
            <div key={category}>
              <h4 className="font-bold text-gray-500 uppercase text-xs mb-4">{category}</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {serviceList.map(service => (
                  <div key={service.id} className="bg-white p-5 rounded-2xl border shadow-sm flex flex-col">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-3">
                        {React.createElement(icons[service.icon] || icons.Package, { size: 20, className: "text-brand-primary" })}
                        <p className="font-black text-lg text-gray-800">{service.name}</p>
                      </div>
                      <p className="font-black text-xl text-brand-primary">${service.price.toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-gray-400 pt-2 border-t mt-auto">
                      <span>Cód: {service.id}</span>
                      <span>|</span>
                      <span>{service.subcategory}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
              <tr>
                <th className="px-6 py-3">Nombre del Servicio</th><th className="px-6 py-3">Categoría</th><th className="px-6 py-3">Código</th><th className="px-6 py-3 text-right">Precio</th>
              </tr>
            </thead>
            <tbody>
              {filteredServices.map(service => (
                <tr key={service.id} className="border-b hover:bg-gray-50">
                  <td className="px-6 py-4 font-bold text-gray-800">{service.name}</td>
                  <td className="px-6 py-4 text-gray-600">{service.category} / {service.subcategory}</td>
                  <td className="px-6 py-4 text-gray-500 font-mono">{service.id}</td>
                  <td className="px-6 py-4 text-right font-bold text-brand-primary">${service.price.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Crear Nuevo Servicio">
        <form onSubmit={handleAddService} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-bold text-gray-600 block mb-1">Categoría Padre</label>
              <input list="main-categories" name="category" value={newService.category} onChange={handleCategoryChange} className="w-full p-2 border rounded-lg" placeholder="Ej: Peluquería" required />
              <datalist id="main-categories">
                {categories.map(cat => <option key={cat.id} value={cat.name} />)}
              </datalist>
            </div>
            <div>
              <label className="text-sm font-bold text-gray-600 block mb-1">Segunda Categoría</label>
              <input list="sub-categories" name="subcategory" value={newService.subcategory} onChange={handleInputChange} className="w-full p-2 border rounded-lg" placeholder="Ej: Corte" required disabled={!newService.category} />
              <datalist id="sub-categories">
                {availableSubcategories.map(sub => <option key={sub} value={sub} />)}
              </datalist>
            </div>
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Nombre del Servicio</label>
            <input type="text" name="name" value={newService.name} onChange={handleInputChange} className="w-full p-2 border rounded-lg" required />
          </div>
          <div>
            <label className="text-sm font-bold text-gray-600 block mb-1">Icono del Servicio</label>
            <IconPicker value={newService.icon} onChange={(iconName) => setNewService(prev => ({ ...prev, icon: iconName }))} />
          </div>
          <div className="grid grid-cols-2 gap-4 items-end">
            <div>
              <label className="text-sm font-bold text-gray-600 block mb-1">Código Identificador</label>
              <input type="text" name="id" value={newService.id} onChange={handleInputChange} className="w-full p-2 border rounded-lg" required />
            </div>
            <div>
              <label className="text-sm font-bold text-gray-600 block mb-1">Precio</label>
              <div className="flex items-center gap-2">
                <input 
                  type="text" 
                  name="price" 
                  value={newService.price === '' ? '' : newService.price.toLocaleString('es-ES')} 
                  onChange={handlePriceChange} 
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
          <button type="submit" className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:brightness-90 transition-all mt-4">
            Guardar Servicio
          </button>
        </form>
      </Modal>
    </div>
  );
};