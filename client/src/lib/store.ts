import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, subDays, format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

// --- Types ---

export type UserRole = 'barber' | 'client';

export interface Barbershop {
  id: string;
  name: string;
  slug: string;
  ownerId: string;
  logo?: string;
  coverImage?: string;
  phone: string;
  address: string;
  description: string;
  themeColor?: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string; // Mock auth
  phone?: string;
  barbershopId?: string; // For barbers (their shop)
  avatar?: string;
}

export interface Service {
  id: string;
  barbershopId: string;
  name: string;
  description: string;
  price: number;
  durationMinutes: number;
  active: boolean;
  image?: string;
}

export type AppointmentStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

export interface Appointment {
  id: string;
  barbershopId: string;
  clientId: string;
  serviceId: string;
  date: string; // ISO string
  status: AppointmentStatus;
  price: number; // Price at time of booking
  notes?: string;
}

export interface Expense {
  id: string;
  barbershopId: string;
  name: string;
  amount: number;
  category: string;
  date: string; // ISO string
  notes?: string;
}

// --- Mock Data ---

const MOCK_BARBERSHOP_ID = 'shop-1';
const MOCK_BARBER_ID = 'barber-1';

const INITIAL_BARBERSHOP: Barbershop = {
  id: MOCK_BARBERSHOP_ID,
  name: 'Royal Cuts Barbershop',
  slug: 'royal-cuts',
  ownerId: MOCK_BARBER_ID,
  phone: '(11) 99999-8888',
  address: 'Rua Augusta, 1500 - São Paulo, SP',
  description: 'Classic cuts, hot towel shaves, and a premium experience.',
};

const INITIAL_SERVICES: Service[] = [
  {
    id: 's1',
    barbershopId: MOCK_BARBERSHOP_ID,
    name: 'Corte Clássico',
    description: 'Corte de cabelo com tesoura e máquina, acabamento na navalha.',
    price: 60,
    durationMinutes: 45,
    active: true,
  },
  {
    id: 's2',
    barbershopId: MOCK_BARBERSHOP_ID,
    name: 'Barba & Toalha Quente',
    description: 'Barba modelada com ritual de toalha quente e massagem facial.',
    price: 45,
    durationMinutes: 30,
    active: true,
  },
  {
    id: 's3',
    barbershopId: MOCK_BARBERSHOP_ID,
    name: 'Combo Royal (Corte + Barba)',
    description: 'A experiência completa.',
    price: 95,
    durationMinutes: 75,
    active: true,
  },
];

// Generate some mock appointments
const generateAppointments = (): Appointment[] => {
  const apps: Appointment[] = [];
  const today = new Date();
  
  // Past completed appointments
  for (let i = 1; i <= 10; i++) {
    apps.push({
      id: `app-past-${i}`,
      barbershopId: MOCK_BARBERSHOP_ID,
      clientId: `client-${i % 3}`,
      serviceId: i % 2 === 0 ? 's1' : 's3',
      date: subDays(today, i).toISOString(),
      status: 'completed',
      price: i % 2 === 0 ? 60 : 95,
    });
  }

  // Future appointments
  for (let i = 1; i <= 5; i++) {
    apps.push({
      id: `app-future-${i}`,
      barbershopId: MOCK_BARBERSHOP_ID,
      clientId: `client-${i % 3}`,
      serviceId: 's2',
      date: addDays(today, i).toISOString(),
      status: i === 1 ? 'confirmed' : 'pending',
      price: 45,
    });
  }
  
  return apps;
};

const INITIAL_APPOINTMENTS = generateAppointments();

const INITIAL_EXPENSES: Expense[] = [
  {
    id: 'exp-1',
    barbershopId: MOCK_BARBERSHOP_ID,
    name: 'Lâminas de Barbear',
    amount: 120.50,
    category: 'Insumos',
    date: subDays(new Date(), 2).toISOString(),
  },
  {
    id: 'exp-2',
    barbershopId: MOCK_BARBERSHOP_ID,
    name: 'Conta de Luz',
    amount: 350.00,
    category: 'Contas',
    date: subDays(new Date(), 10).toISOString(),
  },
];

// --- Store ---

interface AppState {
  currentUser: User | null;
  barbershops: Barbershop[];
  services: Service[];
  appointments: Appointment[];
  expenses: Expense[];
  
  // Actions
  loginAsBarber: (email: string) => void;
  loginAsClient: (email: string) => void;
  logout: () => void;
  
  addService: (service: Omit<Service, 'id' | 'barbershopId'>) => void;
  toggleService: (id: string) => void;
  deleteService: (id: string) => void;
  
  addAppointment: (app: Omit<Appointment, 'id' | 'status' | 'price'>) => void;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  
  addExpense: (exp: Omit<Expense, 'id' | 'barbershopId'>) => void;
  deleteExpense: (id: string) => void;

  updateBarbershop: (shop: Partial<Barbershop>) => void;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      barbershops: [INITIAL_BARBERSHOP],
      services: INITIAL_SERVICES,
      appointments: INITIAL_APPOINTMENTS,
      expenses: INITIAL_EXPENSES,

      loginAsBarber: (email) => {
        set({
          currentUser: {
            id: MOCK_BARBER_ID,
            name: 'Barber Owner',
            email,
            role: 'barber',
            barbershopId: MOCK_BARBERSHOP_ID,
          },
        });
      },

      loginAsClient: (email) => {
        set({
          currentUser: {
            id: 'client-logged-in',
            name: 'John Client',
            email,
            role: 'client',
          },
        });
      },

      logout: () => set({ currentUser: null }),

      addService: (service) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        const newService: Service = {
          ...service,
          id: Math.random().toString(36).substr(2, 9),
          barbershopId: currentUser.barbershopId,
          active: true,
        };
        set((state) => ({ services: [...state.services, newService] }));
      },

      toggleService: (id) => {
        set((state) => ({
          services: state.services.map((s) =>
            s.id === id ? { ...s, active: !s.active } : s
          ),
        }));
      },

      deleteService: (id) => {
        set((state) => ({
          services: state.services.filter((s) => s.id !== id),
        }));
      },

      addAppointment: (app) => {
        const service = get().services.find(s => s.id === app.serviceId);
        if (!service) return;

        const newApp: Appointment = {
          ...app,
          id: Math.random().toString(36).substr(2, 9),
          status: 'pending',
          price: service.price,
        };
        set((state) => ({ appointments: [...state.appointments, newApp] }));
      },

      updateAppointmentStatus: (id, status) => {
        set((state) => ({
          appointments: state.appointments.map((a) =>
            a.id === id ? { ...a, status } : a
          ),
        }));
      },

      addExpense: (exp) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;

        const newExp: Expense = {
          ...exp,
          id: Math.random().toString(36).substr(2, 9),
          barbershopId: currentUser.barbershopId,
        };
        set((state) => ({ expenses: [...state.expenses, newExp] }));
      },

      deleteExpense: (id) => {
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        }));
      },

      updateBarbershop: (shop) => {
         const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        set((state) => ({
          barbershops: state.barbershops.map((s) =>
            s.id === currentUser.barbershopId ? { ...s, ...shop } : s
          ),
        }));
      }
    }),
    {
      name: 'barberpro-storage',
    }
  )
);
