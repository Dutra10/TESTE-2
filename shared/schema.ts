import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: text("role").default("barber"),
  barbershopId: varchar("barbershop_id"),
});

export const collaborators = pgTable("collaborators", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  barbershopId: varchar("barbershop_id").notNull(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  phone: text("phone").default(""),
  email: text("email").default(""),
  password: text("password").default(""),
  commissionPercent: integer("commission_percent").default(50),
  active: boolean("active").default(true),
  isOwner: boolean("is_owner").default(false),
  avatarUrl: text("avatar_url").default(""),
  autoAcceptAppointments: boolean("auto_accept_appointments").default(false),
  workingHours: json("working_hours").default({}),
});

export const barbershops = pgTable("barbershops", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  ownerId: varchar("owner_id").notNull(),
  phone: text("phone").default(""),
  address: text("address").default(""),
  description: text("description").default(""),
  workingHours: json("working_hours").default({}),
  autoAcceptBookings: boolean("auto_accept_bookings").default(false),
});

export const services = pgTable("services", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  barbershopId: varchar("barbershop_id").notNull(),
  collaboratorId: varchar("collaborator_id"),
  name: text("name").notNull(),
  price: json("price").default(0),
  durationMinutes: json("duration_minutes").default(30),
  description: text("description").default(""),
  active: json("active").default(true),
});

export const appointments = pgTable("appointments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  barbershopId: varchar("barbershop_id").notNull(),
  collaboratorId: varchar("collaborator_id"),
  clientId: varchar("client_id").notNull(),
  clientName: text("client_name").default(""),
  serviceIds: text("service_ids").array().default([]),
  date: text("date").notNull(),
  status: text("status").default("pending"),
  price: json("price").default(0),
  notes: text("notes").default(""),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  email: true,
  password: true,
  name: true,
  role: true,
  barbershopId: true,
});

export const insertBarbershopSchema = createInsertSchema(barbershops).pick({
  name: true,
  slug: true,
  ownerId: true,
  phone: true,
  address: true,
  description: true,
  workingHours: true,
  autoAcceptBookings: true,
});

export const insertServiceSchema = createInsertSchema(services).pick({
  barbershopId: true,
  collaboratorId: true,
  name: true,
  price: true,
  durationMinutes: true,
  description: true,
  active: true,
});

export const insertAppointmentSchema = createInsertSchema(appointments).pick({
  barbershopId: true,
  collaboratorId: true,
  clientId: true,
  clientName: true,
  serviceIds: true,
  date: true,
  status: true,
  price: true,
  notes: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertBarbershop = z.infer<typeof insertBarbershopSchema>;
export type Barbershop = typeof barbershops.$inferSelect;
export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointments.$inferSelect;

export const insertCollaboratorSchema = createInsertSchema(collaborators).pick({
  barbershopId: true,
  name: true,
  slug: true,
  phone: true,
  email: true,
  password: true,
  commissionPercent: true,
  active: true,
  isOwner: true,
  avatarUrl: true,
  autoAcceptAppointments: true,
  workingHours: true,
});

export type InsertCollaborator = z.infer<typeof insertCollaboratorSchema>;
export type Collaborator = typeof collaborators.$inferSelect;
