import React, { useState } from 'react';
import { Building, Users, Palette, Save, UserPlus, Trash2, Check, UploadCloud, Tags, Edit2 } from 'lucide-react';

const TabButton = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
      active ? 'bg-brand-primary text-white' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
    }`}
  >
    {icon}
    {label}
  </button>
);

const permissionsConfig = [
  { id: 'dashboard', label: 'Ver Panel de Control' },
  { id: 'pos', label: 'Usar Punto de Venta (POS)' },
  { id: 'taller', label: 'Acceder al Taller (Órdenes)' },
  { id: 'caja', label: 'Gestión de Caja Diaria' },
  { id: 'clientes', label: 'Gestionar Base de Clientes' },
  { id: 'servicios', label: 'Gestionar Catálogo de Servicios' },
  { id: 'finanzas', label: 'Ver Inteligencia Financiera' },
  { id: 'configuracion', label: 'Acceder a Configuración' },
];

export const ConfiguracionView = ({ businessInfo, setBusinessInfo, team, setTeam, colors, setColors, financeCategories, setFinanceCategories, operatorPermissions, setOperatorPermissions, sellerPermissions, setSellerPermissions }) => {
  const [activeTab, setActiveTab] = useState('negocio');
  const [localBusinessInfo, setLocalBusinessInfo] = useState(businessInfo);
  const [newTeamMember, setNewTeamMember] = useState({ name: '', email: '', role: 'operario' });
  const [localColors, setLocalColors] = useState(colors);
  
  const [selectedCategoryType, setSelectedCategoryType] = useState('costosFijos');
  const [newCategory, setNewCategory] = useState('');

  const handleBusinessInfoChange = (e) => {
    const { name, value } = e.target;
    setLocalBusinessInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveBusinessInfo = () => {
    setBusinessInfo(localBusinessInfo);
    alert('Información del negocio guardada.');
  };

  const handleLogoChange = (e) => {
    const file = e.target.files[0];
    if (file && file.type === "image/png") {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalBusinessInfo(prev => ({ ...prev, logo: reader.result }));
      };
      reader.readAsDataURL(file);
    } else {
      alert("Por favor, sube un archivo en formato PNG.");
    }
  };

  const handleAddTeamMember = (e) => {
    e.preventDefault();
    if (!newTeamMember.name || !newTeamMember.email) {
      alert("Por favor, complete el nombre y el correo del nuevo miembro.");
      return;
    }
    const memberToAdd = { id: crypto.randomUUID(), ...newTeamMember };
    setTeam(prev => [...prev, memberToAdd]);
    setNewTeamMember({ name: '', email: '', role: 'operario' });
  };

  const handleDeleteTeamMember = (id) => {
    if (window.confirm('¿Estás seguro de que quieres eliminar a este miembro del equipo?')) {
      setTeam(prev => prev.filter(member => member.id !== id));
    }
  };

  const handlePermissionChange = (permissionId) => {
    setOperatorPermissions(prev => ({ ...prev, [permissionId]: !prev[permissionId] }));
  };

  const handleSellerPermissionChange = (permissionId) => {
    setSellerPermissions(prev => ({ ...prev, [permissionId]: !prev[permissionId] }));
  };

  const handleColorChange = (e) => {
    const { name, value } = e.target;
    setLocalColors(prev => ({ ...prev, [name]: value }));
  };

  const handleSaveColors = () => {
    setColors(localColors);
    alert('Apariencia guardada.');
  };

  const handleAddCategory = (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    setFinanceCategories(prev => ({
      ...prev,
      [selectedCategoryType]: [...prev[selectedCategoryType], newCategory.trim()]
    }));
    setNewCategory('');
  };

  const handleDeleteCategory = (type, catToDelete) => {
    if (window.confirm(`¿Estás seguro de eliminar "${catToDelete}"?`)) {
      setFinanceCategories(prev => ({
        ...prev,
        [type]: prev[type].filter(cat => cat !== catToDelete)
      }));
    }
  };

  const handleEditCategory = (type, oldCat) => {
    const newCatName = window.prompt('Editar nombre de la categoría:', oldCat);
    if (newCatName && newCatName.trim() !== '' && newCatName !== oldCat) {
      setFinanceCategories(prev => ({ ...prev, [type]: prev[type].map(cat => cat === oldCat ? newCatName.trim() : cat) }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-4 rounded-2xl border shadow-sm flex items-center gap-2 overflow-x-auto">
        <TabButton icon={<Building size={16} />} label="Negocio" active={activeTab === 'negocio'} onClick={() => setActiveTab('negocio')} />
        <TabButton icon={<Users size={16} />} label="Equipo y Roles" active={activeTab === 'equipo'} onClick={() => setActiveTab('equipo')} />
        <TabButton icon={<Palette size={16} />} label="Apariencia" active={activeTab === 'apariencia'} onClick={() => setActiveTab('apariencia')} />
        <TabButton icon={<Tags size={16} />} label="Categorías Financieras" active={activeTab === 'categorias'} onClick={() => setActiveTab('categorias')} />
      </div>

      {activeTab === 'negocio' && (
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h3 className="font-bold text-gray-800 mb-6">Información del Negocio</h3>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-sm font-bold text-gray-600 block mb-1">Razón Social</label>
                <input type="text" name="razonSocial" value={localBusinessInfo.razonSocial} onChange={handleBusinessInfoChange} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-bold text-gray-600 block mb-1">Giro Comercial</label>
                <input type="text" name="giro" value={localBusinessInfo.giro} onChange={handleBusinessInfoChange} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-bold text-gray-600 block mb-1">RUT</label>
                <input type="text" name="rut" value={localBusinessInfo.rut} onChange={handleBusinessInfoChange} className="w-full p-2 border rounded-lg" />
              </div>
              <div>
                <label className="text-sm font-bold text-gray-600 block mb-1">Correo Electrónico</label>
                <input type="email" name="email" value={localBusinessInfo.email} onChange={handleBusinessInfoChange} className="w-full p-2 border rounded-lg" />
              </div>
              <div className="md:col-span-2">
                <label className="text-sm font-bold text-gray-600 block mb-1">Dirección</label>
                <input type="text" name="address" value={localBusinessInfo.address} onChange={handleBusinessInfoChange} className="w-full p-2 border rounded-lg" />
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600 block">Logo del Negocio (PNG)</label>
              <div className="w-full aspect-video bg-gray-50 rounded-lg border-2 border-dashed flex items-center justify-center">
                {localBusinessInfo.logo ? (
                  <img src={localBusinessInfo.logo} alt="Logo Preview" className="max-h-full max-w-full object-contain" />
                ) : (
                  <p className="text-xs text-gray-400">Sin logo</p>
                )}
              </div>
              <label htmlFor="logo-upload" className="cursor-pointer flex items-center justify-center gap-2 w-full bg-gray-100 text-gray-700 font-bold px-4 py-2 rounded-xl hover:bg-gray-200 transition-all">
                <UploadCloud size={16} /> Subir Logo
              </label>
              <input id="logo-upload" type="file" accept="image/png" onChange={handleLogoChange} className="hidden" />
            </div>
          </div>
          <div className="mt-6 text-right">
            <button onClick={handleSaveBusinessInfo} className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all ml-auto">
              <Save size={16} /> Guardar Cambios
            </button>
          </div>
        </div>
      )}

      {activeTab === 'equipo' && (
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Miembros del Equipo</h3>
            <form onSubmit={handleAddTeamMember} className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 items-end">
              <input
                type="text"
                placeholder="Nombre del nuevo miembro"
                value={newTeamMember.name}
                onChange={(e) => setNewTeamMember({ ...newTeamMember, name: e.target.value })}
                className="w-full p-2 border rounded-lg"
                required
              />
              <input
                type="email"
                placeholder="Correo de ingreso"
                value={newTeamMember.email}
                onChange={(e) => setNewTeamMember({ ...newTeamMember, email: e.target.value })}
                className="w-full p-2 border rounded-lg"
                required
              />
              <select
                value={newTeamMember.role}
                onChange={(e) => setNewTeamMember({ ...newTeamMember, role: e.target.value })}
                className="p-2 border rounded-lg bg-white"
              >
                <option value="operario">Operario</option>
                <option value="administrador">Administrador</option>
                <option value="vendedor">Vendedor</option>
              </select>
              <button type="submit" className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all">
                <UserPlus size={16} /> Agregar
              </button>
            </form>
            <div className="space-y-2">
              {team.map(member => (
                <div key={member.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-bold text-gray-800">{member.name}</p>
                    <p className="text-xs text-gray-500">{member.email} - <span className={`font-bold uppercase ${
                      member.role === 'administrador' ? 'text-red-500' :
                      member.role === 'operario' ? 'text-blue-500' : 'text-green-500'
                    }`}>{member.role}</span></p>
                  </div>
                  <button onClick={() => handleDeleteTeamMember(member.id)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-100 rounded-full">
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border shadow-sm">
            <h3 className="font-bold text-gray-800 mb-4">Permisos por Rol</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-6 py-3">Módulo / Facultad</th>
                    <th className="px-6 py-3 text-center">Administrador</th>
                    <th className="px-6 py-3 text-center">Operario</th>
                    <th className="px-6 py-3 text-center">Vendedor</th>
                  </tr>
                </thead>
                <tbody>
                  {permissionsConfig.map(perm => (
                    <tr key={perm.id} className="border-b">
                      <td className="px-6 py-4 font-semibold text-gray-700">{perm.label}</td>
                      <td className="px-6 py-4 text-center">
                        <div className="inline-flex items-center justify-center w-6 h-6 bg-brand-secondary/20 rounded-full">
                          <Check size={16} className="text-brand-secondary" />
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={operatorPermissions[perm.id]}
                            onChange={() => handlePermissionChange(perm.id)}
                          />
                          <div className="relative w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
                        </label>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <label className="inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            className="sr-only peer"
                            checked={sellerPermissions[perm.id]}
                            onChange={() => handleSellerPermissionChange(perm.id)}
                          />
                          <div className="relative w-11 h-6 bg-gray-200 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-brand-primary"></div>
                        </label>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-6 text-right">
              <button onClick={() => alert('Permisos de operario guardados (simulación).')} className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all ml-auto">
                <Save size={16} /> Guardar Permisos
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'apariencia' && (
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h3 className="font-bold text-gray-800 mb-6">Personalización de Colores</h3>
          <p className="text-sm text-gray-500 mb-6">Ajusta los colores principales de la aplicación para que coincidan con la identidad de tu marca.</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600 block">Color Primario</label>
              <p className="text-xs text-gray-500">Usado en botones, enlaces y elementos activos.</p>
              <input type="color" name="primary" value={localColors.primary} onChange={handleColorChange} className="w-full h-12 p-1 border rounded-lg" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600 block">Color Secundario</label>
              <p className="text-xs text-gray-500">Usado para indicadores de éxito y confirmaciones.</p>
              <input type="color" name="secondary" value={localColors.secondary} onChange={handleColorChange} className="w-full h-12 p-1 border rounded-lg" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600 block">Color de Acento</label>
              <p className="text-xs text-gray-500">Usado para alertas y notificaciones.</p>
              <input type="color" name="accent" value={localColors.accent} onChange={handleColorChange} className="w-full h-12 p-1 border rounded-lg" />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-600 block">Color de Fondo</label>
              <p className="text-xs text-gray-500">Color general del fondo de la aplicación.</p>
              <input type="color" name="background" value={localColors.background} onChange={handleColorChange} className="w-full h-12 p-1 border rounded-lg" />
            </div>
          </div>
          <div className="mt-8 text-right">
            <button onClick={handleSaveColors} className="flex items-center justify-center gap-2 bg-brand-primary text-white font-bold px-4 py-2 rounded-xl hover:brightness-90 transition-all ml-auto">
              <Save size={16} /> Guardar Colores
            </button>
          </div>
        </div>
      )}

      {activeTab === 'categorias' && (
        <div className="bg-white p-6 rounded-2xl border shadow-sm">
          <h3 className="font-bold text-gray-800 mb-4">Gestión de Categorías Financieras</h3>
          <p className="text-sm text-gray-500 mb-8">Administra las listas desplegables para los movimientos de Caja y los costos de tu Punto de Equilibrio.</p>
          
          <div className="flex flex-col md:flex-row gap-6">
            <div className="md:w-1/3 space-y-4">
              <label className="text-sm font-bold text-gray-600 block">¿Qué deseas configurar?</label>
              <div className="flex flex-col gap-2">
                <button onClick={() => setSelectedCategoryType('costosFijos')} className={`p-3 rounded-xl border font-bold text-left transition-all ${selectedCategoryType === 'costosFijos' ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' : 'hover:bg-gray-50 text-gray-600'}`}>Costos Fijos (Pto. Eq.)</button>
                <button onClick={() => setSelectedCategoryType('costosVariables')} className={`p-3 rounded-xl border font-bold text-left transition-all ${selectedCategoryType === 'costosVariables' ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' : 'hover:bg-gray-50 text-gray-600'}`}>Costos Variables (Pto. Eq.)</button>
                <button onClick={() => setSelectedCategoryType('ingresos')} className={`p-3 rounded-xl border font-bold text-left transition-all ${selectedCategoryType === 'ingresos' ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' : 'hover:bg-gray-50 text-gray-600'}`}>Categorías de Ingresos</button>
                <button onClick={() => setSelectedCategoryType('egresos')} className={`p-3 rounded-xl border font-bold text-left transition-all ${selectedCategoryType === 'egresos' ? 'bg-brand-primary/10 border-brand-primary text-brand-primary' : 'hover:bg-gray-50 text-gray-600'}`}>Categorías de Egresos</button>
              </div>
            </div>
            
            <div className="md:w-2/3 bg-gray-50 p-6 rounded-2xl border">
              <form onSubmit={handleAddCategory} className="flex gap-2 mb-6">
                <input 
                  type="text" 
                  value={newCategory} 
                  onChange={e => setNewCategory(e.target.value)} 
                  placeholder="Nombre de la nueva categoría..." 
                  className="flex-1 p-3 border rounded-xl bg-white"
                />
                <button type="submit" className="bg-brand-primary text-white font-bold px-6 py-3 rounded-xl hover:brightness-90 transition-all">Agregar</button>
              </form>
              
              <div className="space-y-2">
                {financeCategories[selectedCategoryType].map((cat, idx) => (
                  <div key={idx} className="flex justify-between items-center p-3 bg-white rounded-xl border shadow-sm">
                    <span className="font-bold text-gray-700">{cat}</span>
                    <div className="flex gap-2">
                      <button onClick={() => handleEditCategory(selectedCategoryType, cat)} className="p-2 text-gray-400 hover:text-brand-primary hover:bg-brand-primary/10 rounded-lg transition-colors"><Edit2 size={16} /></button>
                      <button onClick={() => handleDeleteCategory(selectedCategoryType, cat)} className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-100 rounded-lg transition-colors"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};