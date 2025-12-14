import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { addDays, subDays, format, startOfMonth, endOfMonth, isWithinInterval } from 'date-fns';

// --- Types ---

export type UserRole = 'barber' | 'client' | 'collaborator';

export interface WorkingHours {
  monday: { enabled: boolean; start: string; end: string };
  tuesday: { enabled: boolean; start: string; end: string };
  wednesday: { enabled: boolean; start: string; end: string };
  thursday: { enabled: boolean; start: string; end: string };
  friday: { enabled: boolean; start: string; end: string };
  saturday: { enabled: boolean; start: string; end: string };
  sunday: { enabled: boolean; start: string; end: string };
  slotDuration?: number; // Duration in minutes: 30 or 60
}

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
  workingHours?: WorkingHours;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  password?: string; // Mock auth
  phone?: string;
  barbershopId?: string; // For barbers (their shop) or collaborators
  collaboratorId?: string; // For collaborators - their ID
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
  clientName?: string; // Name of the client who made the appointment
  serviceIds: string[]; // Multiple services in one appointment
  date: string; // ISO string
  status: AppointmentStatus;
  price: number; // Total price for all services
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

const INITIAL_SERVICES: Service[] = [];

// Generate some mock appointments
const generateAppointments = (): Appointment[] => {
  return [];
};

const INITIAL_APPOINTMENTS = generateAppointments();

const INITIAL_EXPENSES: Expense[] = [];

// --- Store ---

interface RegisteredAccount {
  email: string;
  password: string;
  name: string;
  role: UserRole;
  shopName?: string; // For barbers
  barbershopId?: string; // For barbers - links to their barbershop
}

interface AppState {
  currentUser: User | null;
  barbershops: Barbershop[];
  services: Service[];
  appointments: Appointment[];
  expenses: Expense[];
  registeredAccounts: RegisteredAccount[];
  
  // Actions
  registerAccount: (account: RegisteredAccount) => Promise<{ success: boolean; barbershopSlug?: string }>;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginAsBarber: (email: string, password: string) => boolean;
  loginAsClient: (email: string, password: string) => boolean;
  loginAsCollaborator: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  
  addService: (service: Omit<Service, 'id' | 'barbershopId'>) => void;
  toggleService: (id: string) => void;
  deleteService: (id: string) => void;
  
  addAppointment: (app: any) => void;
  updateAppointmentStatus: (id: string, status: AppointmentStatus) => void;
  setAppointments: (appointments: Appointment[]) => void;
  syncAppointmentsFromAPI: (barbershopId: string) => Promise<void>;
  
  addExpense: (exp: Omit<Expense, 'id' | 'barbershopId'>) => void;
  deleteExpense: (id: string) => void;
  syncExpensesFromAPI: (barbershopId: string) => Promise<void>;

  updateBarbershop: (shop: Partial<Barbershop>) => void;
  
  getClientNameById: (clientId: string) => string;
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentUser: null,
      barbershops: [],
      services: [],
      appointments: [],
      expenses: [],
      registeredAccounts: [],

      registerAccount: async (account) => {
        const { registeredAccounts, barbershops } = get();
        if (registeredAccounts.some(a => a.email === account.email)) {
          return { success: false }; // Email already exists
        }

        let barbershopId = undefined;
        let barbershopSlug = undefined;
        
        // If registering a barber, create an empty barbershop for them
        if (account.role === 'barber') {
          const newBarbershopId = 'shop-' + Math.random().toString(36).substr(2, 9);
          // Generate slug: lowercase, remove special chars, replace spaces with hyphens
          const slugName = (account.shopName || 'barbearia')
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '') // Remove special characters
            .replace(/\s+/g, '-') // Replace spaces with hyphens
            .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
          
          const newBarbershop: Barbershop = {
            id: newBarbershopId,
            name: account.shopName || 'Minha Barbearia',
            slug: slugName,
            ownerId: 'barber-' + Math.random().toString(36).substr(2, 9),
            phone: '',
            address: '',
            description: '',
          };
          
          barbershopSlug = slugName;
          
          // Add to local store
          set((state) => ({
            barbershops: [...state.barbershops, newBarbershop]
          }));
          
          // CRITICAL: Sync to backend API and AWAIT completion
          try {
            const res = await fetch('/api/barbershops', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                name: newBarbershop.name,
                slug: newBarbershop.slug,
                ownerId: newBarbershop.ownerId,
                phone: newBarbershop.phone,
                address: newBarbershop.address,
                description: newBarbershop.description,
              })
            });
            
            if (!res.ok) {
              console.error('❌ Failed to sync barbershop to backend:', res.status, res.statusText);
              barbershopId = newBarbershopId;
            } else {
              const data = await res.json();
              const backendBarbershop = data.barbershop;
              
              // Update the store with the backend ID
              set((state) => ({
                barbershops: state.barbershops.map(s => 
                  s.id === newBarbershopId ? { ...s, id: backendBarbershop.id } : s
                ),
                registeredAccounts: state.registeredAccounts.map(acc =>
                  acc.barbershopId === newBarbershopId ? { ...acc, barbershopId: backendBarbershop.id } : acc
                ),
                currentUser: state.currentUser?.barbershopId === newBarbershopId 
                  ? { ...state.currentUser, barbershopId: backendBarbershop.id }
                  : state.currentUser
              }));
              
              barbershopId = backendBarbershop.id;
              console.log('✅ Barbershop synced to backend with ID:', backendBarbershop.id);
            }
          } catch (err) {
            console.error('❌ Error syncing barbershop to backend:', err);
            barbershopId = newBarbershopId;
          }
        }

        const accountWithShop = { ...account, barbershopId };
        set((state) => ({
          registeredAccounts: [...state.registeredAccounts, accountWithShop]
        }));
        return { success: true, barbershopSlug };
      },

      login: async (email, password) => {
        try {
          const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          
          if (!res.ok) {
            const error = await res.json();
            return { success: false, error: error.error || 'Erro ao fazer login' };
          }
          
          const data = await res.json();
          const { role, user } = data;
          
          set({
            services: [],
            appointments: [],
            expenses: [],
            currentUser: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: role as UserRole,
              barbershopId: user.barbershopId,
              collaboratorId: user.collaboratorId,
            },
          });
          
          // Sync barbershop data if user has one
          if (user.barbershopId) {
            fetch(`/api/barbershops`)
              .then(res => res.json())
              .then(data => {
                if (data.barbershops && Array.isArray(data.barbershops)) {
                  const backendBarbershop = data.barbershops.find((s: any) => s.id === user.barbershopId);
                  if (backendBarbershop) {
                    set((state) => ({
                      barbershops: [backendBarbershop]
                    }));
                  }
                }
              })
              .catch(err => console.error('❌ Error syncing barbershop:', err));

            fetch(`/api/services/${user.barbershopId}`)
              .then(res => res.json())
              .then(data => {
                if (data.services && Array.isArray(data.services)) {
                  set((state) => ({
                    services: data.services
                  }));
                }
              })
              .catch(err => console.error('❌ Error syncing services:', err));

            fetch(`/api/appointments?barbershopId=${user.barbershopId}`)
              .then(res => res.json())
              .then(data => {
                if (data.appointments && Array.isArray(data.appointments)) {
                  set((state) => ({
                    appointments: data.appointments
                  }));
                }
              })
              .catch(err => console.error('❌ Error syncing appointments:', err));

            fetch(`/api/expenses?barbershopId=${user.barbershopId}`)
              .then(res => res.json())
              .then(data => {
                if (data.expenses && Array.isArray(data.expenses)) {
                  set((state) => ({
                    expenses: data.expenses
                  }));
                }
              })
              .catch(err => console.error('❌ Error syncing expenses:', err));
          }
          
          return { success: true };
        } catch (err) {
          return { success: false, error: 'Erro de conexão' };
        }
      },

      loginAsBarber: (email, password) => {
        const { registeredAccounts, barbershops } = get();
        const account = registeredAccounts.find(a => a.email === email && a.role === 'barber');
        
        if (!account || account.password !== password) {
          return false; // Invalid credentials
        }

        set((state) => {
          // CRITICAL: Clear all data and only load THIS barbershop's data
          return {
            services: [],
            appointments: [],
            expenses: [],
            barbershops: state.barbershops, // Keep all barbershops, but will fetch this one's data
            currentUser: {
              id: 'barber-' + email.replace(/[^a-z0-9]/gi, ''),
              name: account.name,
              email,
              role: 'barber',
              barbershopId: account.barbershopId,
            },
          };
        });
        
        // Sync THIS BARBERSHOP'S data from backend
        if (account.barbershopId) {
          // Fetch barbershop by ID from backend
          fetch(`/api/barbershops`)
            .then(res => res.json())
            .then(data => {
              if (data.barbershops && Array.isArray(data.barbershops)) {
                const backendBarbershop = data.barbershops.find((s: any) => s.id === account.barbershopId);
                if (backendBarbershop) {
                  set((state) => ({
                    barbershops: [backendBarbershop]
                  }));
                }
              }
            })
            .catch(err => console.error('❌ Error syncing barbershop:', err));

          // Fetch ONLY THIS BARBERSHOP's services from backend
          fetch(`/api/services/${account.barbershopId}`)
            .then(res => res.json())
            .then(data => {
              if (data.services && Array.isArray(data.services)) {
                set((state) => ({
                  services: data.services
                }));
              }
            })
            .catch(err => console.error('❌ Error syncing services:', err));

          // Fetch ONLY THIS BARBERSHOP's appointments from backend
          fetch(`/api/appointments?barbershopId=${account.barbershopId}`)
            .then(res => res.json())
            .then(data => {
              if (data.appointments && Array.isArray(data.appointments)) {
                set((state) => ({
                  appointments: data.appointments
                }));
              }
            })
            .catch(err => console.error('❌ Error syncing appointments:', err));

          // Fetch ONLY THIS BARBERSHOP's expenses from backend
          fetch(`/api/expenses?barbershopId=${account.barbershopId}`)
            .then(res => res.json())
            .then(data => {
              if (data.expenses && Array.isArray(data.expenses)) {
                set((state) => ({
                  expenses: data.expenses
                }));
              }
            })
            .catch(err => console.error('❌ Error syncing expenses:', err));
        }
        
        return true;
      },

      loginAsClient: (email, password) => {
        const { registeredAccounts } = get();
        const account = registeredAccounts.find(a => a.email === email && a.role === 'client');
        
        if (!account || account.password !== password) {
          return false; // Invalid credentials
        }

        set((state) => ({
          // Clear previous user's data for fresh client session
          appointments: [],
          expenses: [],
          currentUser: {
            id: 'client-' + email.replace(/[^a-z0-9]/gi, ''),
            name: account.name,
            email,
            role: 'client',
          },
        }));

        // Sync all barbershops for client to view
        fetch(`/api/barbershops`)
          .then(res => res.json())
          .then(data => {
            if (data.barbershops && Array.isArray(data.barbershops)) {
              set((state) => ({
                barbershops: data.barbershops
              }));
            }
          })
          .catch(err => console.error('❌ Error syncing barbershops:', err));

        return true;
      },

      loginAsCollaborator: async (email, password) => {
        try {
          const res = await fetch('/api/collaborators/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
          });
          
          if (!res.ok) {
            return false;
          }
          
          const data = await res.json();
          const collaborator = data.collaborator;
          
          set((state) => {
            return {
              services: [],
              appointments: [],
              expenses: [],
              barbershops: state.barbershops,
              currentUser: {
                id: collaborator.id,
                name: collaborator.name,
                email: collaborator.email,
                role: 'collaborator',
                barbershopId: collaborator.barbershopId,
                collaboratorId: collaborator.id,
              },
            };
          });
          
          // Fetch barbershop data
          fetch(`/api/barbershops`)
            .then(res => res.json())
            .then(data => {
              if (data.barbershops && Array.isArray(data.barbershops)) {
                const backendBarbershop = data.barbershops.find((s: any) => s.id === collaborator.barbershopId);
                if (backendBarbershop) {
                  set((state) => ({
                    barbershops: [backendBarbershop]
                  }));
                }
              }
            })
            .catch(err => console.error('❌ Error syncing barbershop:', err));

          // Fetch services
          fetch(`/api/services/${collaborator.barbershopId}`)
            .then(res => res.json())
            .then(data => {
              if (data.services && Array.isArray(data.services)) {
                set((state) => ({
                  services: data.services
                }));
              }
            })
            .catch(err => console.error('❌ Error syncing services:', err));

          // Fetch appointments
          fetch(`/api/appointments?barbershopId=${collaborator.barbershopId}`)
            .then(res => res.json())
            .then(data => {
              if (data.appointments && Array.isArray(data.appointments)) {
                set((state) => ({
                  appointments: data.appointments
                }));
              }
            })
            .catch(err => console.error('❌ Error syncing appointments:', err));

          return true;
        } catch (err) {
          console.error('❌ Error logging in as collaborator:', err);
          return false;
        }
      },

      logout: () => set({ currentUser: null }),

      addService: (service) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        const tempId = Math.random().toString(36).substr(2, 9);
        const newService: Service = {
          ...service,
          id: tempId,
          barbershopId: currentUser.barbershopId,
          active: true,
        };
        
        // Add to local store with temp ID
        set((state) => ({ services: [...state.services, newService] }));
        
        // Sync to backend API
        fetch('/api/services', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            barbershopId: currentUser.barbershopId,
            name: service.name,
            price: service.price,
            durationMinutes: service.durationMinutes,
            description: service.description,
          })
        })
        .then(res => {
          if (!res.ok) {
            console.error('❌ Failed to sync service to backend:', res.status);
            return;
          }
          return res.json();
        })
        .then(data => {
          if (!data.service) {
            console.error('❌ No service returned from backend');
            return;
          }
          // Update local store with backend ID
          set((state) => ({
            services: state.services.map(s =>
              s.id === tempId ? { ...s, id: data.service.id } : s
            )
          }));
          console.log('✅ Service synced to backend:', service.name, 'ID:', data.service.id);
        })
        .catch(err => console.error('❌ Error syncing service:', err));
      },

      toggleService: (id) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        const service = get().services.find(s => s.id === id);
        if (!service) return;
        
        const newActive = !service.active;
        
        set((state) => ({
          services: state.services.map((s) =>
            s.id === id && s.barbershopId === currentUser.barbershopId ? { ...s, active: newActive } : s
          ),
        }));
        
        // Sync to backend
        fetch(`/api/services/${id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            barbershopId: currentUser.barbershopId,
            active: newActive
          })
        })
        .then(res => res.json())
        .then(data => console.log(`✅ Serviço ${id} toggled para:`, newActive))
        .catch(err => console.error('❌ Erro ao sincronizar serviço:', err));
      },

      deleteService: (id) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        set((state) => ({
          services: state.services.filter((s) => !(s.id === id && s.barbershopId === currentUser.barbershopId)),
        }));
        
        // Sync to backend API
        fetch(`/api/services/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ barbershopId: currentUser.barbershopId })
        })
        .catch(err => console.error('❌ Error deleting service:', err));
      },

      addAppointment: (app) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) {
          console.error("❌ Cannot add appointment: no barbershopId");
          return;
        }
        
        // CRITICAL: Validate barbershopId matches
        if (app.barbershopId !== currentUser.barbershopId) {
          console.error("❌ Cannot add appointment: barbershopId mismatch");
          return;
        }
        
        // Calculate total price from all selected services
        const selectedServices = get().services.filter(s => app.serviceIds.includes(s.id));
        if (selectedServices.length === 0) return;
        
        const totalPrice = selectedServices.reduce((sum, s) => sum + s.price, 0);

        const newApp: Appointment = {
          ...app,
          id: app.id || Math.random().toString(36).substr(2, 9),
          status: 'pending',
          barbershopId: currentUser.barbershopId,
          price: app.price || totalPrice,
        };
        set((state) => ({ appointments: [...state.appointments, newApp] }));
      },

      updateAppointmentStatus: async (id, status) => {
        try {
          const { currentUser } = get();
          if (!currentUser?.barbershopId) throw new Error("No barbershopId");
          
          console.log(`🔄 Atualizando agendamento ${id} para ${status}`);
          // Update on backend API
          const response = await fetch(`/api/appointments/${id}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status, barbershopId: currentUser.barbershopId }),
          });

          console.log(`📡 Resposta do servidor: ${response.status}`);
          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Erro ao atualizar status");
          }

          const updatedAppointment = await response.json();
          console.log(`✅ Agendamento atualizado:`, updatedAppointment);

          // Update local store
          set((state) => ({
            appointments: state.appointments.map((a) =>
              a.id === id ? { ...a, status } : a
            ),
          }));
        } catch (err) {
          console.error("❌ Erro ao atualizar status do agendamento:", err);
        }
      },

      setAppointments: (appointments) => {
        set({ appointments });
      },

      syncAppointmentsFromAPI: async (barbershopId) => {
        try {
          if (!barbershopId) {
            console.error("❌ syncAppointmentsFromAPI: barbershopId not provided");
            return;
          }
          
          const response = await fetch(`/api/appointments?barbershopId=${barbershopId}`);
          const data = await response.json();
          
          console.log(`🔄 Sincronizando agendamentos para barbershop ${barbershopId}:`, data.appointments?.length || 0);
          
          if (data.appointments && Array.isArray(data.appointments)) {
            // CRITICAL: Only set appointments from THIS barbershop
            set({ appointments: data.appointments });
          }
        } catch (err) {
          console.error("❌ Erro ao sincronizar agendamentos:", err);
        }
      },

      addExpense: (exp) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;

        // Garantir que a data é YYYY-MM-DD (sem timezone)
        let dateStr = String(exp.date);
        if (dateStr.includes('T')) {
          dateStr = dateStr.split('T')[0]; // ISO format -> YYYY-MM-DD
        }

        const newExp: Expense = {
          ...exp,
          id: Math.random().toString(36).substr(2, 9),
          barbershopId: currentUser.barbershopId,
          date: dateStr,
        };
        
        // Update local state first
        set((state) => ({ expenses: [...state.expenses, newExp] }));
        
        // Sync to backend
        fetch('/api/expenses', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            barbershopId: currentUser.barbershopId,
            name: exp.name,
            amount: exp.amount,
            category: exp.category,
            date: dateStr,
            notes: exp.notes,
          })
        })
        .then(res => res.json())
        .then(data => console.log('✅ Despesa salva no backend:', data.expense.id))
        .catch(err => console.error('❌ Erro ao sincronizar despesa:', err));
      },

      deleteExpense: (id) => {
        const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        // Update local state first
        set((state) => ({
          expenses: state.expenses.filter((e) => e.id !== id),
        }));
        
        // Sync to backend
        fetch(`/api/expenses/${id}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ barbershopId: currentUser.barbershopId })
        })
        .then(res => res.json())
        .then(data => console.log('✅ Despesa removida do backend'))
        .catch(err => console.error('❌ Erro ao deletar despesa:', err));
      },

      syncExpensesFromAPI: async (barbershopId: string) => {
        try {
          if (!barbershopId) {
            console.error("❌ syncExpensesFromAPI: barbershopId not provided");
            return;
          }
          
          const response = await fetch(`/api/expenses?barbershopId=${barbershopId}`);
          const data = await response.json();
          
          console.log(`🔄 Sincronizando despesas para barbershop ${barbershopId}:`, data.expenses?.length || 0);
          
          if (data.expenses && Array.isArray(data.expenses)) {
            set({ expenses: data.expenses });
          }
        } catch (err) {
          console.error("❌ Erro ao sincronizar despesas:", err);
        }
      },

      updateBarbershop: (shop) => {
         const { currentUser } = get();
        if (!currentUser?.barbershopId) return;
        
        set((state) => ({
          barbershops: state.barbershops.map((s) =>
            s.id === currentUser.barbershopId ? { ...s, ...shop } : s
          ),
        }));
        
        // Sync to backend
        fetch(`/api/barbershops/${currentUser.barbershopId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(shop)
        })
        .then(res => res.json())
        .then(data => console.log('✅ Barbershop atualizada no backend:', data.barbershop.workingHours?.slotDuration))
        .catch(err => console.error('❌ Erro ao sincronizar barbearia:', err));
      },

      getClientNameById: (clientId: string) => {
        // Try to find by currentUser first (for current logged-in client)
        const { currentUser, registeredAccounts } = get();
        if (currentUser?.id === clientId) {
          return currentUser.name;
        }
        // Otherwise search registered accounts
        const account = registeredAccounts.find(a => a.role === 'client' && a.email);
        return account?.name || 'Cliente';
      }
    }),
    {
      name: 'barberpro-storage-v5',
    }
  )
);
