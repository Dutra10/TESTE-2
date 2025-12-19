import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";

// Configure multer for avatar uploads
const avatarStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(process.cwd(), "uploads", "avatars");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${uniqueSuffix}${ext}`);
  }
});

const uploadAvatar = multer({
  storage: avatarStorage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Tipo de arquivo não permitido. Use JPG, PNG, GIF ou WebP."));
    }
  }
});

const expensesStore: any[] = [];
let expenseIdCounter = 0;

// Store connected clients per barbershop
const barberConnections = new Map<string, Set<any>>();

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // WebSocket for real-time notifications
  const wss = new WebSocketServer({ server: httpServer, path: "/ws/agenda" });

  wss.on("connection", (ws, req) => {
    const url = new URL(req.url || "", `http://${req.headers.host}`);
    const barbershopId = url.searchParams.get("barbershopId");

    if (!barbershopId) {
      ws.close();
      return;
    }

    // Add client to barbershop connections
    if (!barberConnections.has(barbershopId)) {
      barberConnections.set(barbershopId, new Set());
    }
    barberConnections.get(barbershopId)?.add(ws);

    ws.on("close", () => {
      barberConnections.get(barbershopId)?.delete(ws);
    });

    ws.on("error", () => {
      barberConnections.get(barbershopId)?.delete(ws);
    });
  });

  // Export function to notify barbers of new appointments
  (app as any).notifyBarbers = (barbershopId: string, appointmentData: any) => {
    const connections = barberConnections.get(barbershopId);
    if (connections) {
      connections.forEach((client) => {
        if (client.readyState === 1) { // OPEN
          client.send(
            JSON.stringify({
              type: "new_appointment",
              data: appointmentData,
            })
          );
        }
      });
    }
  };

  // Serve uploaded files
  app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

  // POST /api/upload/avatar - Upload avatar image
  app.post("/api/upload/avatar", uploadAvatar.single("avatar"), (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ error: "Nenhum arquivo enviado" });
      }
      
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      console.log(`✅ Avatar uploaded: ${avatarUrl}`);
      res.json({ success: true, avatarUrl });
    } catch (err) {
      console.error("❌ Error uploading avatar:", err);
      res.status(500).json({ error: "Erro ao fazer upload da foto" });
    }
  });

  // ===== UNIFIED AUTH ROUTES =====

  // POST /api/auth/register - Register new barber
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { email, password, name, shopName } = req.body;
      
      if (!email || !password || !name || !shopName) {
        return res.status(400).json({ error: "Todos os campos são obrigatórios" });
      }
      
      if (password.length < 1) {
        return res.status(400).json({ error: "Senha é obrigatória" });
      }
      
      // Check if email already exists
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: "Email já cadastrado" });
      }
      
      const existingCollaborator = await storage.getCollaboratorByEmail(email);
      if (existingCollaborator) {
        return res.status(400).json({ error: "Email já cadastrado como colaborador" });
      }
      
      // Create slug from shop name
      const slug = shopName.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      
      // Check if slug exists
      const existingShop = await storage.getBarbershopBySlug(slug);
      if (existingShop) {
        return res.status(400).json({ error: "Nome de barbearia já existe" });
      }
      
      // Create user
      const user = await storage.createUser({
        username: email,
        email,
        password,
        name,
        role: 'barber',
      });
      
      // Create barbershop
      const barbershop = await storage.createBarbershop({
        name: shopName,
        slug,
        ownerId: user.id,
        phone: '',
        address: '',
        description: '',
        workingHours: {},
      });
      
      // Update user with barbershopId
      await storage.updateUser(user.id, { barbershopId: barbershop.id });
      
      // Create owner as collaborator (so owner can receive appointments)
      const ownerSlug = name.toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      
      const ownerCollaborator = await storage.createCollaborator({
        barbershopId: barbershop.id,
        name: name,
        slug: ownerSlug,
        phone: '',
        email: email,
        password: '', // Owner logs in via users table
        commissionPercent: 100,
        active: true,
        isOwner: true,
      });
      
      console.log(`✅ New barber registered: ${user.email} with shop ${barbershop.name}, owner collaborator: ${ownerCollaborator.id}`);
      
      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: 'barber',
          barbershopId: barbershop.id,
        },
        barbershop: {
          id: barbershop.id,
          name: barbershop.name,
          slug: barbershop.slug,
        }
      });
    } catch (err) {
      console.error("❌ Error registering barber:", err);
      res.status(500).json({ error: "Erro ao criar conta" });
    }
  });

  // POST /api/auth/login - Unified login for barbers and collaborators
  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Email e senha são obrigatórios" });
      }
      
      // First, check if it's a barber (user)
      const user = await storage.getUserByEmail(email);
      if (user) {
        const isValid = await bcrypt.compare(password, user.password);
        if (isValid) {
          // Get owner's collaborator record to get their collaboratorId
          let collaboratorId = null;
          if (user.barbershopId) {
            const ownerCollab = await storage.getOwnerCollaborator(user.barbershopId);
            collaboratorId = ownerCollab?.id || null;
          }
          
          console.log(`✅ Barber logged in: ${user.email}, collaboratorId: ${collaboratorId}`);
          return res.json({
            success: true,
            role: 'barber',
            user: {
              id: user.id,
              email: user.email,
              name: user.name,
              barbershopId: user.barbershopId,
              collaboratorId: collaboratorId,
            }
          });
        }
      }
      
      // Then, check if it's a collaborator
      const collaborator = await storage.getCollaboratorByEmail(email);
      if (collaborator && collaborator.password) {
        // Check if password is hashed (starts with $2b$) or plain text
        const isHashed = collaborator.password.startsWith('$2b$') || collaborator.password.startsWith('$2a$');
        let isValid = false;
        
        if (isHashed) {
          isValid = await bcrypt.compare(password, collaborator.password);
        } else {
          // Plain text password (legacy) - check directly
          isValid = (password === collaborator.password);
          
          // If valid, hash the password for security
          if (isValid) {
            const hashedPassword = await bcrypt.hash(password, 10);
            await storage.updateCollaboratorPassword(collaborator.id, hashedPassword);
            console.log(`🔐 Migrated plain text password to hash for: ${collaborator.email}`);
          }
        }
        
        if (isValid) {
          if (!collaborator.active) {
            return res.status(401).json({ error: "Colaborador inativo" });
          }
          console.log(`✅ Collaborator logged in: ${collaborator.name}`);
          return res.json({
            success: true,
            role: 'collaborator',
            user: {
              id: collaborator.id,
              email: collaborator.email,
              name: collaborator.name,
              barbershopId: collaborator.barbershopId,
              collaboratorId: collaborator.id,
            }
          });
        }
      }
      
      return res.status(401).json({ error: "Email ou senha incorretos" });
    } catch (err) {
      console.error("❌ Error logging in:", err);
      res.status(500).json({ error: "Erro ao fazer login" });
    }
  });

  // POST /api/appointments - Create new appointment
  app.post("/api/appointments", async (req, res) => {
    try {
      const { barbershopId, collaboratorId, clientId, clientName, serviceIds, date, price, notes } = req.body;
      
      // Validate barbershopId exists
      if (!barbershopId || !clientId || !date) {
        return res.status(400).json({ error: "barbershopId, clientId and date required" });
      }
      
      // Check if the COLLABORATOR has auto-accept enabled (each collaborator has their own setting)
      let initialStatus = "pending";
      if (collaboratorId) {
        const collaborator = await storage.getCollaborator(collaboratorId);
        if (collaborator?.autoAcceptAppointments) {
          initialStatus = "confirmed";
        }
      }
      
      const appointment = await storage.createAppointment({
        barbershopId,
        collaboratorId: collaboratorId || null,
        clientId,
        clientName: clientName || "",
        serviceIds: serviceIds || [],
        date,
        status: initialStatus,
        price: price || 0,
        notes: notes || ""
      });
      
      console.log("📝 New appointment created:", appointment.id, "collaboratorId:", collaboratorId || "none", "status:", initialStatus);
      
      res.json({ success: true, appointment });
    } catch (err) {
      res.status(500).json({ error: "Failed to create appointment" });
    }
  });

  // GET /api/appointments - Get all appointments for specific barbershop (all except cancelled)
  app.get("/api/appointments", async (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      const collaboratorId = req.query.collaboratorId as string | undefined;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      let appointments = [];
      
      // If barbershopId is "*", return ALL appointments (for clients viewing their history)
      if (barbershopId === "*") {
        appointments = await storage.getAllAppointments();
      } else {
        // CRITICAL: Only return appointments for THIS barbershop (all except cancelled)
        appointments = await storage.getAppointmentsByBarbershop(barbershopId);
        
        // If collaboratorId is provided, filter to only show that collaborator's appointments
        if (collaboratorId) {
          appointments = appointments.filter(a => a.collaboratorId === collaboratorId);
        }
      }
      
      console.log(`📋 Fetching appointments for ${barbershopId}${collaboratorId ? ` (collaborator: ${collaboratorId})` : ''}: ${appointments.length} found`);
      res.json({ appointments });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  // GET /api/appointments/:id - Get single appointment by ID
  app.get("/api/appointments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const appointment = await storage.getAppointmentById(id);
      
      if (!appointment) {
        return res.status(404).json({ error: "Appointment not found" });
      }
      
      res.json({ appointment });
    } catch (err) {
      console.error("Error fetching appointment:", err);
      res.status(500).json({ error: "Failed to fetch appointment" });
    }
  });

  // PUT /api/appointments/:id - Update appointment status
  app.put("/api/appointments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { status, barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const appointment = await storage.updateAppointment(id, { status });
      if (!appointment) {
        console.error(`❌ Agendamento ${id} NÃO ENCONTRADO`);
        return res.status(404).json({ error: "Appointment not found or unauthorized" });
      }
      
      console.log(`✅ Appointment ${id} status updated to: ${status}`);
      res.json({ success: true, appointment });
    } catch (err) {
      console.error("❌ Error updating appointment:", err);
      res.status(500).json({ error: "Failed to update appointment" });
    }
  });

  // GET /api/barbershops - List all barbershops
  app.get("/api/barbershops", async (req, res) => {
    try {
      const barbershops = await storage.getAllBarbershops();
      console.log(`📍 Listing ${barbershops.length} barbershops`);
      res.json({ barbershops });
    } catch (err) {
      console.error("❌ Error fetching barbershops:", err);
      res.status(500).json({ error: "Failed to fetch barbershops" });
    }
  });

  // GET /api/barbershops/:idOrSlug - Get barbershop by ID or slug
  app.get("/api/barbershops/:idOrSlug", async (req, res) => {
    try {
      const { idOrSlug } = req.params;
      let shop = null;
      
      // Try by ID first (if looks like UUID)
      if (idOrSlug.includes('-')) {
        shop = await storage.getBarbershop(idOrSlug);
      }
      
      // Fall back to slug if not found
      if (!shop) {
        shop = await storage.getBarbershopBySlug(idOrSlug);
      }
      
      if (!shop) {
        console.error(`❌ Barbershop ${idOrSlug} not found`);
        return res.status(404).json({ error: "Barbershop not found" });
      }
      
      // CRITICAL: Always return fresh data, never cache
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
      res.json({ barbershop: shop });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch barbershop" });
    }
  });

  // POST /api/barbershops - Create new barbershop
  app.post("/api/barbershops", async (req, res) => {
    try {
      const { name, slug, phone, address, description, workingHours, ownerId } = req.body;
      
      if (!name || !slug) {
        return res.status(400).json({ error: "name and slug required" });
      }
      
      const newShop = await storage.createBarbershop({
        name,
        slug,
        ownerId: ownerId || `owner-${Math.random().toString(36).substr(2, 9)}`,
        phone: phone || "",
        address: address || "",
        description: description || "",
        workingHours: workingHours || {}
      });
      
      console.log(`✅ Barbershop created: ${newShop.id}`);
      res.json({ success: true, barbershop: newShop });
    } catch (err) {
      res.status(500).json({ error: "Failed to create barbershop" });
    }
  });

  // PUT /api/barbershops/:id - Update barbershop
  app.put("/api/barbershops/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { name, phone, address, description, slug, workingHours, autoAcceptBookings } = req.body;
      
      const updateData: Record<string, any> = {};
      if (name !== undefined) updateData.name = name;
      if (phone !== undefined) updateData.phone = phone;
      if (address !== undefined) updateData.address = address;
      if (description !== undefined) updateData.description = description;
      if (slug !== undefined) updateData.slug = slug;
      if (workingHours !== undefined) updateData.workingHours = workingHours;
      if (autoAcceptBookings !== undefined) updateData.autoAcceptBookings = autoAcceptBookings;
      
      const shop = await storage.updateBarbershop(id, updateData);
      
      if (!shop) {
        return res.status(404).json({ error: "Barbershop not found" });
      }
      
      console.log(`✅ Barbershop ${id} updated, autoAcceptBookings:`, autoAcceptBookings);
      res.json({ success: true, barbershop: shop });
    } catch (err) {
      res.status(500).json({ error: "Failed to update barbershop" });
    }
  });

  // GET /barbershop/:slug/services - Get services by barbershop slug
  app.get("/barbershop/:slug/services", async (req, res) => {
    try {
      const { slug } = req.params;
      
      const shop = await storage.getBarbershopBySlug(slug);
      if (!shop) {
        console.error(`❌ Barbearia com slug ${slug} não encontrada`);
        return res.status(404).json({ error: "Barbearia não encontrada" });
      }
      
      const services = await storage.getServicesByBarbershop(shop.id);
      console.log(`📋 Fetching ${services.length} services for barbershop ${shop.name} (${slug})`);
      res.json(services);
    } catch (err) {
      console.error("Error fetching services:", err);
      res.status(500).json({ error: "Erro ao carregar serviços" });
    }
  });

  // GET /api/services/:barbershopId - Get services for barbershop (legacy)
  app.get("/api/services/:barbershopId", async (req, res) => {
    try {
      const { barbershopId } = req.params;
      const services = await storage.getServicesByBarbershop(barbershopId);
      console.log(`📋 Fetching ${services.length} services for barbershop ${barbershopId}`);
      res.json({ services });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch services" });
    }
  });

  // GET /api/collaborators/:collaboratorId/services - Get services for collaborator
  app.get("/api/collaborators/:collaboratorId/services", async (req, res) => {
    try {
      const { collaboratorId } = req.params;
      const services = await storage.getServicesByCollaborator(collaboratorId);
      console.log(`📋 Fetching ${services.length} services for collaborator ${collaboratorId}`);
      res.json({ services });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch collaborator services" });
    }
  });

  // GET /api/barbershops/:slug/collaborators - Public endpoint to get all collaborators
  app.get("/api/barbershops/:slug/collaborators", async (req, res) => {
    try {
      const { slug } = req.params;
      
      const shop = await storage.getBarbershopBySlug(slug);
      if (!shop) {
        return res.status(404).json({ error: "Barbearia não encontrada" });
      }
      
      const collaborators = await storage.getCollaboratorsByBarbershop(shop.id);
      const activeCollaborators = collaborators.filter(c => c.active);
      
      console.log(`👥 Public: Fetching ${activeCollaborators.length} active collaborators for ${shop.name}`);
      res.json({ 
        collaborators: activeCollaborators.map(c => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          avatarUrl: c.avatarUrl || "",
          workingHours: c.workingHours || {}
        }))
      });
    } catch (err) {
      console.error("❌ Error fetching public collaborators:", err);
      res.status(500).json({ error: "Failed to fetch collaborators" });
    }
  });

  // POST /api/services - Create new service
  app.post("/api/services", async (req, res) => {
    try {
      const { barbershopId, collaboratorId, name, price, durationMinutes, description } = req.body;
      
      if (!barbershopId || !name) {
        return res.status(400).json({ error: "barbershopId and name required" });
      }
      
      console.log(`📝 Creating service: ${name} for collaboratorId: ${collaboratorId || 'owner'}`);
      
      const newService = await storage.createService({
        barbershopId,
        collaboratorId: collaboratorId || null,
        name,
        price: price || 0,
        durationMinutes: durationMinutes || 30,
        description: description || "",
        active: true
      });
      
      res.json({ success: true, service: newService });
    } catch (err) {
      res.status(500).json({ error: "Failed to create service" });
    }
  });

  // PUT /api/services/:id - Toggle service active status
  app.put("/api/services/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId, active } = req.body;
      
      if (!barbershopId || active === undefined) {
        return res.status(400).json({ error: "barbershopId and active required" });
      }
      
      const service = await storage.updateService(id, { active });
      if (!service) {
        return res.status(404).json({ error: "Service not found" });
      }
      
      console.log(`🔄 Service ${id} active status: ${active}`);
      res.json({ success: true, service });
    } catch (err) {
      res.status(500).json({ error: "Failed to update service" });
    }
  });

  // DELETE /api/services/:id - Delete service
  app.delete("/api/services/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const deleted = await storage.deleteService(id);
      if (!deleted) {
        return res.status(404).json({ error: "Service not found" });
      }
      
      console.log(`🗑️ Service ${id} deleted for barbershop ${barbershopId}`);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete service" });
    }
  });

  // GET /api/expenses - Get all expenses for barbershop
  app.get("/api/expenses", (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const expenses = expensesStore.filter(e => e.barbershopId === barbershopId);
      console.log(`💰 Fetching ${expenses.length} expenses for barbershop ${barbershopId}`);
      res.json({ expenses });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch expenses" });
    }
  });

  // POST /api/expenses - Create new expense
  app.post("/api/expenses", (req, res) => {
    try {
      const { barbershopId, name, amount, category, date, notes } = req.body;
      
      if (!barbershopId || !name || !amount) {
        return res.status(400).json({ error: "barbershopId, name and amount required" });
      }
      
      const newExpense = {
        id: `exp-${++expenseIdCounter}`,
        barbershopId,
        name,
        amount: parseFloat(amount),
        category: category || "Geral",
        date: date || new Date().toISOString(),
        notes: notes || ""
      };
      
      expensesStore.push(newExpense);
      console.log(`💾 Expense created: ${newExpense.id} for barbershop ${barbershopId}`);
      res.json({ success: true, expense: newExpense });
    } catch (err) {
      res.status(500).json({ error: "Failed to create expense" });
    }
  });

  // DELETE /api/expenses/:id - Delete expense
  app.delete("/api/expenses/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const expenseIndex = expensesStore.findIndex(e => e.id === id && e.barbershopId === barbershopId);
      if (expenseIndex === -1) {
        return res.status(404).json({ error: "Expense not found" });
      }
      
      expensesStore.splice(expenseIndex, 1);
      console.log(`🗑️ Expense ${id} deleted for barbershop ${barbershopId}`);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: "Failed to delete expense" });
    }
  });

  // ===== COLLABORATORS ROUTES =====

  // POST /api/collaborators/login - Login as collaborator
  app.post("/api/collaborators/login", async (req, res) => {
    try {
      const { email, password } = req.body;
      
      if (!email || !password) {
        return res.status(400).json({ error: "Email e senha são obrigatórios" });
      }
      
      const collaborator = await storage.getCollaboratorByEmail(email);
      if (!collaborator) {
        return res.status(401).json({ error: "Credenciais inválidas" });
      }
      
      if (!collaborator.password) {
        return res.status(401).json({ error: "Credenciais inválidas" });
      }
      
      const isValidPassword = await bcrypt.compare(password, collaborator.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Credenciais inválidas" });
      }
      
      if (!collaborator.active) {
        return res.status(401).json({ error: "Colaborador inativo" });
      }
      
      console.log(`✅ Collaborator logged in: ${collaborator.name} (${collaborator.id})`);
      res.json({ 
        success: true, 
        collaborator: {
          id: collaborator.id,
          barbershopId: collaborator.barbershopId,
          name: collaborator.name,
          slug: collaborator.slug,
          email: collaborator.email,
          commissionPercent: collaborator.commissionPercent
        }
      });
    } catch (err) {
      console.error("❌ Error logging in collaborator:", err);
      res.status(500).json({ error: "Erro ao fazer login" });
    }
  });

  // GET /api/collaborators - Get collaborators for barbershop
  app.get("/api/collaborators", async (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const collaborators = await storage.getCollaboratorsByBarbershop(barbershopId);
      console.log(`👥 Fetching ${collaborators.length} collaborators for barbershop ${barbershopId}`);
      res.json({ collaborators });
    } catch (err) {
      console.error("❌ Error fetching collaborators:", err);
      res.status(500).json({ error: "Failed to fetch collaborators" });
    }
  });

  // GET /api/collaborators/summary - Get financial summary for all collaborators (owner only)
  app.get("/api/collaborators/summary", async (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      // Get all collaborators for this barbershop
      const allCollaborators = await storage.getCollaboratorsByBarbershop(barbershopId);
      
      // Get all completed appointments for this barbershop
      const appointments = await storage.getAppointmentsByBarbershop(barbershopId);
      const completedAppointments = appointments.filter(a => a.status === 'completed');
      
      // Calculate summary for each collaborator
      const summary = allCollaborators.map(collaborator => {
        const collabAppointments = completedAppointments.filter(
          a => a.collaboratorId === collaborator.id
        );
        
        const revenue = collabAppointments.reduce((sum, a) => {
          const price = typeof a.price === 'number' ? a.price : Number(a.price) || 0;
          return sum + price;
        }, 0);
        
        const commissionPercent = collaborator.commissionPercent || 50;
        const commission = revenue * (commissionPercent / 100);
        const toTransfer = revenue - commission;
        
        return {
          collaboratorId: collaborator.id,
          collaboratorName: collaborator.name,
          isOwner: collaborator.isOwner,
          commissionPercent,
          revenue,
          commission,
          toTransfer,
          appointmentsCount: collabAppointments.length
        };
      });
      
      console.log(`📊 Financial summary for ${summary.length} collaborators in barbershop ${barbershopId}`);
      res.json({ summary });
    } catch (err) {
      console.error("❌ Error fetching collaborators summary:", err);
      res.status(500).json({ error: "Failed to fetch collaborators summary" });
    }
  });

  // GET /api/collaborators/by-slug/:barbershopSlug/:collaboratorSlug - Get collaborator by slug
  app.get("/api/collaborators/by-slug/:barbershopSlug/:collaboratorSlug", async (req, res) => {
    try {
      const { barbershopSlug, collaboratorSlug } = req.params;
      
      // First, get the barbershop by slug
      const barbershop = await storage.getBarbershopBySlug(barbershopSlug);
      if (!barbershop) {
        return res.status(404).json({ error: "Barbearia não encontrada" });
      }
      
      // Then, get the collaborator by slug within that barbershop
      const collaborator = await storage.getCollaboratorBySlug(barbershop.id, collaboratorSlug);
      if (!collaborator || !collaborator.active) {
        return res.status(404).json({ error: "Colaborador não encontrado" });
      }
      
      console.log(`👤 Found collaborator ${collaborator.name} for barbershop ${barbershop.name}`);
      res.json({ 
        collaborator: {
          id: collaborator.id,
          barbershopId: collaborator.barbershopId,
          name: collaborator.name,
          slug: collaborator.slug,
          avatarUrl: collaborator.avatarUrl || "",
          workingHours: collaborator.workingHours || {}
        },
        barbershop: barbershop
      });
    } catch (err) {
      console.error("❌ Error fetching collaborator by slug:", err);
      res.status(500).json({ error: "Failed to fetch collaborator" });
    }
  });

  // POST /api/collaborators - Create new collaborator
  app.post("/api/collaborators", async (req, res) => {
    try {
      const { barbershopId, name, slug, phone, email, password, commissionPercent, avatarUrl, autoAcceptAppointments } = req.body;
      
      if (!barbershopId || !name || !slug) {
        return res.status(400).json({ error: "barbershopId, name and slug required" });
      }
      
      if (!password || password.length < 4) {
        return res.status(400).json({ error: "Senha é obrigatória (mínimo 4 caracteres)" });
      }
      
      // Check if slug already exists for this barbershop
      const existing = await storage.getCollaboratorBySlug(barbershopId, slug);
      if (existing) {
        return res.status(400).json({ error: "Slug já existe para outro colaborador" });
      }
      
      const newCollaborator = await storage.createCollaborator({
        barbershopId,
        name,
        slug,
        phone: phone || "",
        email: email || "",
        password: password || "",
        commissionPercent: commissionPercent || 50,
        active: true,
        avatarUrl: avatarUrl || "",
        autoAcceptAppointments: autoAcceptAppointments || false
      });
      
      console.log(`✅ Collaborator created: ${newCollaborator.id} for barbershop ${barbershopId}`);
      const { password: _, ...collaboratorWithoutPassword } = newCollaborator;
      res.json({ success: true, collaborator: collaboratorWithoutPassword });
    } catch (err) {
      console.error("❌ Error creating collaborator:", err);
      res.status(500).json({ error: "Failed to create collaborator" });
    }
  });

  // PUT /api/collaborators/:id - Update collaborator
  app.put("/api/collaborators/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId, name, slug, phone, email, password, commissionPercent, active, avatarUrl, autoAcceptAppointments, workingHours } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const collaborator = await storage.updateCollaborator(id, {
        name,
        slug,
        phone,
        email,
        ...(password && { password }),
        commissionPercent,
        active,
        avatarUrl,
        autoAcceptAppointments,
        ...(workingHours !== undefined && { workingHours }),
      });
      
      if (!collaborator) {
        return res.status(404).json({ error: "Collaborator not found" });
      }
      
      console.log(`✅ Collaborator ${id} updated`);
      const { password: _, ...collaboratorWithoutPassword } = collaborator;
      res.json({ success: true, collaborator: collaboratorWithoutPassword });
    } catch (err) {
      console.error("❌ Error updating collaborator:", err);
      res.status(500).json({ error: "Failed to update collaborator" });
    }
  });

  // DELETE /api/collaborators/:id - Delete collaborator
  app.delete("/api/collaborators/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const deleted = await storage.deleteCollaborator(id);
      if (!deleted) {
        return res.status(404).json({ error: "Collaborator not found" });
      }
      
      console.log(`🗑️ Collaborator ${id} deleted`);
      res.json({ success: true });
    } catch (err) {
      console.error("❌ Error deleting collaborator:", err);
      res.status(500).json({ error: "Failed to delete collaborator" });
    }
  });

  return httpServer;
}
