import { type User, type InsertUser, type Barbershop, type InsertBarbershop, type Service, type InsertService, type Appointment, type InsertAppointment } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getBarbershop(id: string): Promise<Barbershop | undefined>;
  getBarbershopBySlug(slug: string): Promise<Barbershop | undefined>;
  getAllBarbershops(): Promise<Barbershop[]>;
  createBarbershop(shop: InsertBarbershop): Promise<Barbershop>;
  updateBarbershop(id: string, shop: Partial<InsertBarbershop>): Promise<Barbershop | undefined>;
  getServicesByBarbershop(barbershopId: string): Promise<Service[]>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined>;
  deleteService(id: string): Promise<boolean>;
  getAllAppointments(): Promise<Appointment[]>;
  getAppointmentsByBarbershop(barbershopId: string): Promise<Appointment[]>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private barbershops: Map<string, Barbershop>;
  private services: Map<string, Service>;
  private appointments: Map<string, Appointment>;

  constructor() {
    this.users = new Map();
    this.barbershops = new Map();
    this.services = new Map();
    this.appointments = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getBarbershop(id: string): Promise<Barbershop | undefined> {
    return this.barbershops.get(id);
  }

  async getBarbershopBySlug(slug: string): Promise<Barbershop | undefined> {
    return Array.from(this.barbershops.values()).find(s => s.slug === slug);
  }

  async getAllBarbershops(): Promise<Barbershop[]> {
    return Array.from(this.barbershops.values());
  }

  async createBarbershop(shop: InsertBarbershop): Promise<Barbershop> {
    const id = randomUUID();
    const barbershop: Barbershop = {
      id,
      name: shop.name,
      slug: shop.slug,
      ownerId: shop.ownerId,
      phone: shop.phone || "",
      address: shop.address || "",
      description: shop.description || "",
      workingHours: shop.workingHours || {},
    };
    this.barbershops.set(id, barbershop);
    return barbershop;
  }

  async updateBarbershop(id: string, shop: Partial<InsertBarbershop>): Promise<Barbershop | undefined> {
    const existing = this.barbershops.get(id);
    if (!existing) return undefined;
    
    const updated: Barbershop = {
      ...existing,
      name: shop.name ?? existing.name,
      slug: shop.slug ?? existing.slug,
      ownerId: shop.ownerId ?? existing.ownerId,
      phone: shop.phone ?? existing.phone,
      address: shop.address ?? existing.address,
      description: shop.description ?? existing.description,
      workingHours: shop.workingHours ?? existing.workingHours,
    };
    
    this.barbershops.set(id, updated);
    return updated;
  }

  async getServicesByBarbershop(barbershopId: string): Promise<Service[]> {
    return Array.from(this.services.values()).filter(s => s.barbershopId === barbershopId && s.active);
  }

  async createService(service: InsertService): Promise<Service> {
    const id = randomUUID();
    const newService: Service = {
      id,
      barbershopId: service.barbershopId,
      name: service.name,
      price: service.price ?? 0,
      durationMinutes: service.durationMinutes ?? 30,
      description: service.description ?? "",
      active: service.active ?? true,
    };
    this.services.set(id, newService);
    return newService;
  }

  async updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined> {
    const existing = this.services.get(id);
    if (!existing) return undefined;
    
    const updated: Service = {
      ...existing,
      name: service.name ?? existing.name,
      price: service.price ?? existing.price,
      durationMinutes: service.durationMinutes ?? existing.durationMinutes,
      description: service.description ?? existing.description,
      active: service.active ?? existing.active,
    };
    
    this.services.set(id, updated);
    return updated;
  }

  async deleteService(id: string): Promise<boolean> {
    return this.services.delete(id);
  }

  async getAllAppointments(): Promise<Appointment[]> {
    return Array.from(this.appointments.values());
  }

  async getAppointmentsByBarbershop(barbershopId: string): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(a => a.barbershopId === barbershopId && a.status !== 'cancelled');
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const id = randomUUID();
    const newAppointment: Appointment = {
      id,
      barbershopId: appointment.barbershopId,
      clientId: appointment.clientId,
      clientName: appointment.clientName ?? "",
      serviceIds: appointment.serviceIds ?? [],
      serviceNames: appointment.serviceNames ?? [],
      date: appointment.date,
      status: appointment.status ?? "pending",
      price: appointment.price ?? 0,
      notes: appointment.notes ?? "",
    };
    this.appointments.set(id, newAppointment);
    return newAppointment;
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const existing = this.appointments.get(id);
    if (!existing) return undefined;
    
    const updated: Appointment = {
      ...existing,
      status: appointment.status ?? existing.status,
      clientName: appointment.clientName ?? existing.clientName,
      notes: appointment.notes ?? existing.notes,
    };
    
    this.appointments.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
