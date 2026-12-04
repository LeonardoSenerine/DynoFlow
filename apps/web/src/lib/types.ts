// Formatos devolvidos pela API (apps/api).

export type Role = 'admin' | 'operador' | 'cliente';
export type UserStatus = 'pendente' | 'liberado' | 'recusado';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  phoneNumber: string;
  role: Role | null;
  status: UserStatus;
  vehiclePlate: string | null;
  createdAt: string | null;
}

export type OrderStatus = 'pendente' | 'aprovado' | 'recusado';

export interface Piece {
  descricao: string;
  quantidade: number;
  valorUnitario: number;
}

export interface Order {
  id: string;
  uid: string;
  nomeCliente: string;
  modeloCarro: string;
  placa: string;
  tipoCombustivel: string;
  servicoExecutar: string;
  status: OrderStatus;
  dataAgendamento: string | null;
  criadoEm: string | null;
  valorPecas: number;
  valorMaoDeObra: number;
  pecasUtilizadas: Piece[];
}

export type BudgetStatus = 'awaitingValues' | 'waitingClient' | 'approved';

export interface Budget {
  id: string;
  client: string;
  vehicle: string;
  service: string;
  labor: number;
  status: BudgetStatus;
}

export interface Overview {
  orders: Record<OrderStatus, number>;
  upcoming: Order[];
  recentReports: DynoReport[];
  dynoTests: number;
  pendingUsers: number | null;
}

export interface DynoReport {
  id: string;
  vehicle: string;
  plate: string;
  maxPower: number;
  maxTorque: number;
  peakRpm: number;
  fileName: string | null;
  testedAt: string | null;
}
