export const INITIAL_CATEGORIES = [
  { id: 'c1', name: 'Ropa de Gala', subcategories: ['Vestidos', 'Tuxedos', 'Corsetería'] },
  { id: 'c2', name: 'Ropa Casual', subcategories: ['Jeans', 'Poleras', 'Faldas'] },
  { id: 'c3', name: 'Ropa de Trabajo', subcategories: ['Uniformes', 'Delantales', 'Trajes'] },
];

export const INITIAL_SERVICES = [
  { id: 'SERV-001', category: 'Ropa de Gala', subcategory: 'Vestidos', name: 'Ajuste de Talle', price: 15000, description: 'Ajuste lateral', hasIVA: true },
  { id: 'SERV-002', category: 'Ropa Casual', subcategory: 'Jeans', name: 'Basta Simple', price: 5000, description: 'Corte y costura', hasIVA: true },
];

export const INITIAL_CUSTOMERS = [
  { id: 1, name: 'Juan Pérez', phone: '+56912345678', email: 'juan@example.com', channel: 'Instagram', commune: 'Santiago', address: 'Av. Providencia 123' },
  { id: 2, name: 'María López', phone: '+56987654321', email: 'maria@example.com', channel: 'Recomendación', commune: 'Maipú', address: 'Los Pajaritos 456' },
];

export const INITIAL_CASH_SESSIONS = [
  { id: 1, person: 'Admin', date: '2023-10-20', open: 50000, close: 120000, status: 'Closed' }
];

export const INITIAL_TEAM = [
  { id: 't1', name: 'Ana Silva', rut: '11.111.111-1', role: 'Administrador', phone: '91111111' }
];