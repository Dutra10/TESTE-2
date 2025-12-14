import { type User, type InsertUser, type Barbershop, type InsertBarbershop, type Service, type InsertService, type Appointment, type InsertAppointment, users, barbershops, services, appointments } from "@shared/schema";
import { db } from "./db";
import { eq, and, ne } from "drizzle-orm";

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

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getBarbershop(id: string): Promise<Barbershop | undefined> {
    const [shop] = await db.select().from(barbershops).where(eq(barbershops.id, id));
    return shop;
  }

  async getBarbershopBySlug(slug: string): Promise<Barbershop | undefined> {
    const [shop] = await db.select().from(barbershops).where(eq(barbershops.slug, slug));
    return shop;
  }

  async getAllBarbershops(): Promise<Barbershop[]> {
    return await db.select().from(barbershops);
  }

  async createBarbershop(shop: InsertBarbershop): Promise<Barbershop> {
    const [newShop] = await db.insert(barbershops).values({
      name: shop.name,
      slug: shop.slug,
      ownerId: shop.ownerId,
      phone: shop.phone || "",
      address: shop.address || "",
      description: shop.description || "",
      workingHours: shop.workingHours || {},
    }).returning();
    return newShop;
  }

  async updateBarbershop(id: string, shop: Partial<InsertBarbershop>): Promise<Barbershop | undefined> {
    const [updated] = await db.update(barbershops)
      .set({
        ...(shop.name && { name: shop.name }),
        ...(shop.slug && { slug: shop.slug }),
        ...(shop.ownerId && { ownerId: shop.ownerId }),
        ...(shop.phone !== undefined && { phone: shop.phone }),
        ...(shop.address !== undefined && { address: shop.address }),
        ...(shop.description !== undefined && { description: shop.description }),
        ...(shop.workingHours && { workingHours: shop.workingHours }),
      })
      .where(eq(barbershops.id, id))
      .returning();
    return updated;
  }

  async getServicesByBarbershop(barbershopId: string): Promise<Service[]> {
    const allServices = await db.select().from(services).where(eq(services.barbershopId, barbershopId));
    return allServices.filter(s => s.active === true);
  }

  async createService(service: InsertService): Promise<Service> {
    const [newService] = await db.insert(services).values({
      barbershopId: service.barbershopId,
      name: service.name,
      price: service.price ?? 0,
      durationMinutes: service.durationMinutes ?? 30,
      description: service.description ?? "",
      active: service.active ?? true,
    }).returning();
    return newService;
  }

  async updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined> {
    const [updated] = await db.update(services)
      .set({
        ...(service.name && { name: service.name }),
        ...(service.price !== undefined && { price: service.price }),
        ...(service.durationMinutes !== undefined && { durationMinutes: service.durationMinutes }),
        ...(service.description !== undefined && { description: service.description }),
        ...(service.active !== undefined && { active: service.active }),
      })
      .where(eq(services.id, id))
      .returning();
    return updated;
  }

  async deleteService(id: string): Promise<boolean> {
    const result = await db.delete(services).where(eq(services.id, id)).returning();
    return result.length > 0;
  }

  async getAllAppointments(): Promise<Appointment[]> {
    return await db.select().from(appointments);
  }

  async getAppointmentsByBarbershop(barbershopId: string): Promise<Appointment[]> {
    const allAppointments = await db.select().from(appointments).where(eq(appointments.barbershopId, barbershopId));
    return allAppointments.filter(a => a.status !== 'cancelled');
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [newAppointment] = await db.insert(appointments).values({
      barbershopId: appointment.barbershopId,
      clientId: appointment.clientId,
      clientName: appointment.clientName ?? "",
      serviceIds: appointment.serviceIds ?? [],
      date: appointment.date,
      status: appointment.status ?? "pending",
      price: appointment.price ?? 0,
      notes: appointment.notes ?? "",
    }).returning();
    return newAppointment;
  }

  async updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined> {
    const [updated] = await db.update(appointments)
      .set({
        ...(appointment.status && { status: appointment.status }),
        ...(appointment.clientName !== undefined && { clientName: appointment.clientName }),
        ...(appointment.notes !== undefined && { notes: appointment.notes }),
      })
      .where(eq(appointments.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
