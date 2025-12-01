import { type User, type InsertUser, type Barbershop, type InsertBarbershop } from "@shared/schema";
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
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private barbershops: Map<string, Barbershop>;

  constructor() {
    this.users = new Map();
    this.barbershops = new Map();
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
}

export const storage = new MemStorage();
