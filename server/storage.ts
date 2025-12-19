import { type User, type InsertUser, type Barbershop, type InsertBarbershop, type Service, type InsertService, type Appointment, type InsertAppointment, type Collaborator, type InsertCollaborator, users, barbershops, services, appointments, collaborators } from "@shared/schema";
import { db } from "./db";
import { eq, and, ne } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, user: Partial<InsertUser>): Promise<User | undefined>;
  getBarbershop(id: string): Promise<Barbershop | undefined>;
  getBarbershopBySlug(slug: string): Promise<Barbershop | undefined>;
  getAllBarbershops(): Promise<Barbershop[]>;
  createBarbershop(shop: InsertBarbershop): Promise<Barbershop>;
  updateBarbershop(id: string, shop: Partial<InsertBarbershop>): Promise<Barbershop | undefined>;
  getServicesByBarbershop(barbershopId: string): Promise<Service[]>;
  getServicesByCollaborator(collaboratorId: string): Promise<Service[]>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, service: Partial<InsertService>): Promise<Service | undefined>;
  deleteService(id: string): Promise<boolean>;
  getAllAppointments(): Promise<Appointment[]>;
  getAppointmentsByBarbershop(barbershopId: string): Promise<Appointment[]>;
  getAppointmentById(id: string): Promise<Appointment | undefined>;
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  updateAppointment(id: string, appointment: Partial<InsertAppointment>): Promise<Appointment | undefined>;
  getCollaborator(id: string): Promise<Collaborator | undefined>;
  getCollaboratorsByBarbershop(barbershopId: string): Promise<Collaborator[]>;
  getCollaboratorBySlug(barbershopId: string, slug: string): Promise<Collaborator | undefined>;
  getCollaboratorByEmail(email: string): Promise<Collaborator | undefined>;
  getOwnerCollaborator(barbershopId: string): Promise<Collaborator | undefined>;
  createCollaborator(collaborator: InsertCollaborator): Promise<Collaborator>;
  updateCollaborator(id: string, collaborator: Partial<InsertCollaborator>): Promise<Collaborator | undefined>;
  updateCollaboratorPassword(id: string, hashedPassword: string): Promise<void>;
  deleteCollaborator(id: string): Promise<boolean>;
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

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const [user] = await db.insert(users).values({
      ...insertUser,
      password: hashedPassword,
    }).returning();
    return user;
  }

  async updateUser(id: string, userData: Partial<InsertUser>): Promise<User | undefined> {
    const [updated] = await db.update(users)
      .set({
        ...(userData.name && { name: userData.name }),
        ...(userData.email && { email: userData.email }),
        ...(userData.barbershopId !== undefined && { barbershopId: userData.barbershopId }),
      })
      .where(eq(users.id, id))
      .returning();
    return updated;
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
        ...(shop.autoAcceptBookings !== undefined && { autoAcceptBookings: shop.autoAcceptBookings }),
      })
      .where(eq(barbershops.id, id))
      .returning();
    return updated;
  }

  async getServicesByBarbershop(barbershopId: string): Promise<Service[]> {
    const allServices = await db.select().from(services).where(eq(services.barbershopId, barbershopId));
    return allServices.filter(s => s.active === true);
  }

  async getServicesByCollaborator(collaboratorId: string): Promise<Service[]> {
    const allServices = await db.select().from(services).where(eq(services.collaboratorId, collaboratorId));
    return allServices.filter(s => s.active === true);
  }

  async createService(service: InsertService): Promise<Service> {
    const [newService] = await db.insert(services).values({
      barbershopId: service.barbershopId,
      collaboratorId: service.collaboratorId || null,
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

  async getAppointmentById(id: string): Promise<Appointment | undefined> {
    const [appointment] = await db.select().from(appointments).where(eq(appointments.id, id));
    return appointment;
  }

  async createAppointment(appointment: InsertAppointment): Promise<Appointment> {
    const [newAppointment] = await db.insert(appointments).values({
      barbershopId: appointment.barbershopId,
      collaboratorId: appointment.collaboratorId ?? null,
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

  async getCollaborator(id: string): Promise<Collaborator | undefined> {
    const [collaborator] = await db.select().from(collaborators).where(eq(collaborators.id, id));
    return collaborator;
  }

  async getCollaboratorsByBarbershop(barbershopId: string): Promise<Collaborator[]> {
    const allCollaborators = await db.select().from(collaborators).where(eq(collaborators.barbershopId, barbershopId));
    return allCollaborators.filter(c => c.active === true);
  }

  async getCollaboratorBySlug(barbershopId: string, slug: string): Promise<Collaborator | undefined> {
    const [collaborator] = await db.select().from(collaborators).where(
      and(eq(collaborators.barbershopId, barbershopId), eq(collaborators.slug, slug))
    );
    return collaborator;
  }

  async getCollaboratorByEmail(email: string): Promise<Collaborator | undefined> {
    const [collaborator] = await db.select().from(collaborators).where(eq(collaborators.email, email));
    return collaborator;
  }

  async getOwnerCollaborator(barbershopId: string): Promise<Collaborator | undefined> {
    const [collaborator] = await db.select().from(collaborators)
      .where(and(
        eq(collaborators.barbershopId, barbershopId),
        eq(collaborators.isOwner, true)
      ));
    return collaborator;
  }

  async createCollaborator(collaborator: InsertCollaborator): Promise<Collaborator> {
    const hashedPassword = collaborator.password 
      ? await bcrypt.hash(collaborator.password, 10) 
      : "";
    
    const [newCollaborator] = await db.insert(collaborators).values({
      barbershopId: collaborator.barbershopId,
      name: collaborator.name,
      slug: collaborator.slug,
      phone: collaborator.phone ?? "",
      email: collaborator.email ?? "",
      password: hashedPassword,
      commissionPercent: collaborator.commissionPercent ?? 50,
      active: collaborator.active ?? true,
      isOwner: collaborator.isOwner ?? false,
      avatarUrl: collaborator.avatarUrl ?? "",
      autoAcceptAppointments: collaborator.autoAcceptAppointments ?? false,
      workingHours: collaborator.workingHours ?? {},
    }).returning();
    return newCollaborator;
  }

  async updateCollaborator(id: string, collaborator: Partial<InsertCollaborator>): Promise<Collaborator | undefined> {
    const hashedPassword = collaborator.password 
      ? await bcrypt.hash(collaborator.password, 10) 
      : undefined;
    
    const [updated] = await db.update(collaborators)
      .set({
        ...(collaborator.name && { name: collaborator.name }),
        ...(collaborator.slug && { slug: collaborator.slug }),
        ...(collaborator.phone !== undefined && { phone: collaborator.phone }),
        ...(collaborator.email !== undefined && { email: collaborator.email }),
        ...(hashedPassword && { password: hashedPassword }),
        ...(collaborator.commissionPercent !== undefined && { commissionPercent: collaborator.commissionPercent }),
        ...(collaborator.active !== undefined && { active: collaborator.active }),
        ...(collaborator.avatarUrl !== undefined && { avatarUrl: collaborator.avatarUrl }),
        ...(collaborator.autoAcceptAppointments !== undefined && { autoAcceptAppointments: collaborator.autoAcceptAppointments }),
        ...(collaborator.workingHours !== undefined && { workingHours: collaborator.workingHours }),
      })
      .where(eq(collaborators.id, id))
      .returning();
    return updated;
  }

  async updateCollaboratorPassword(id: string, hashedPassword: string): Promise<void> {
    await db.update(collaborators)
      .set({ password: hashedPassword })
      .where(eq(collaborators.id, id));
  }

  async deleteCollaborator(id: string): Promise<boolean> {
    const result = await db.delete(collaborators).where(eq(collaborators.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
