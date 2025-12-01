import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";

// In-memory store for appointments (acts as server-side state)
const appointmentsStore: any[] = [];
const barbershopsStore: any[] = [
  {
    id: "shop-1",
    name: "Royal Cuts Barbershop",
    slug: "royal-cuts",
    ownerId: "barber-1",
    phone: "(11) 99999-8888",
    address: "Rua Augusta, 1500 - São Paulo, SP",
    description: "Classic cuts, hot towel shaves, and a premium experience."
  }
];
const servicesStore: any[] = [];
const expensesStore: any[] = [];
let appointmentIdCounter = 0;
let barbershopIdCounter = 1;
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

  // POST /api/appointments - Create new appointment
  app.post("/api/appointments", (req, res) => {
    try {
      const appointment = req.body;
      
      // Validate barbershopId exists
      if (!appointment.barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      appointment.id = appointment.id || `app-${++appointmentIdCounter}`;
      appointment.status = appointment.status || "pending";
      
      appointmentsStore.push(appointment);
      console.log("📝 New appointment created:", appointment.id, "for barbershop:", appointment.barbershopId);
      
      res.json({ success: true, appointment });
    } catch (err) {
      res.status(500).json({ error: "Failed to create appointment" });
    }
  });

  // GET /api/appointments - Get all appointments for specific barbershop (all except cancelled)
  app.get("/api/appointments", (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      // CRITICAL: Only return appointments for THIS barbershop (all except cancelled)
      const appointments = appointmentsStore.filter(
        a => a.barbershopId === barbershopId && a.status !== "cancelled"
      );
      
      console.log(`📋 Fetching appointments for ${barbershopId}: ${appointments.length} found`);
      res.json({ appointments });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  // PUT /api/appointments/:id - Update appointment status
  app.put("/api/appointments/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { status, barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const appointment = appointmentsStore.find(a => a.id === id && a.barbershopId === barbershopId);
      if (!appointment) {
        console.error(`❌ Agendamento ${id} NÃO ENCONTRADO ou não pertence a barbershop ${barbershopId}`);
        return res.status(404).json({ error: "Appointment not found or unauthorized" });
      }
      
      appointment.status = status;
      console.log(`✅ Appointment ${id} status updated to: ${status}`);
      res.json({ success: true, appointment });
    } catch (err) {
      console.error("❌ Error updating appointment:", err);
      res.status(500).json({ error: "Failed to update appointment" });
    }
  });

  // GET /api/barbershops - List all barbershops
  app.get("/api/barbershops", (req, res) => {
    try {
      console.log(`📍 Listing ${barbershopsStore.length} barbershops`);
      res.json({ barbershops: barbershopsStore });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch barbershops" });
    }
  });

  // GET /api/barbershops/:slug - Get barbershop by slug
  app.get("/api/barbershops/:slug", (req, res) => {
    try {
      const { slug } = req.params;
      const shop = barbershopsStore.find(s => s.slug === slug);
      
      if (!shop) {
        console.error(`❌ Barbershop with slug ${slug} not found`);
        return res.status(404).json({ error: "Barbershop not found" });
      }
      
      res.json({ barbershop: shop });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch barbershop" });
    }
  });

  // POST /api/barbershops - Create new barbershop
  app.post("/api/barbershops", (req, res) => {
    try {
      const { name, slug, phone, address, description, workingHours } = req.body;
      
      if (!name || !slug) {
        return res.status(400).json({ error: "name and slug required" });
      }
      
      const newShop = {
        id: `shop-${++barbershopIdCounter}`,
        name,
        slug,
        ownerId: req.body.ownerId || `owner-${Math.random().toString(36).substr(2, 9)}`,
        phone: phone || "",
        address: address || "",
        description: description || "",
        workingHours: workingHours || {}
      };
      
      barbershopsStore.push(newShop);
      console.log(`✅ Barbershop created: ${newShop.id}`);
      res.json({ success: true, barbershop: newShop });
    } catch (err) {
      res.status(500).json({ error: "Failed to create barbershop" });
    }
  });

  // PUT /api/barbershops/:id - Update barbershop
  app.put("/api/barbershops/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { name, phone, address, description, slug, workingHours } = req.body;
      
      const shop = barbershopsStore.find(s => s.id === id);
      if (!shop) {
        return res.status(404).json({ error: "Barbershop not found" });
      }
      
      if (name) shop.name = name;
      if (phone !== undefined) shop.phone = phone;
      if (address !== undefined) shop.address = address;
      if (description !== undefined) shop.description = description;
      if (slug) shop.slug = slug;
      if (workingHours) shop.workingHours = workingHours;
      
      console.log(`✅ Barbershop ${id} updated with workingHours:`, workingHours?.slotDuration);
      res.json({ success: true, barbershop: shop });
    } catch (err) {
      res.status(500).json({ error: "Failed to update barbershop" });
    }
  });

  // GET /barbershop/:slug/services - Get services by barbershop slug
  app.get("/barbershop/:slug/services", (req, res) => {
    try {
      const { slug } = req.params;
      
      const shop = barbershopsStore.find(s => s.slug === slug);
      if (!shop) {
        console.error(`❌ Barbearia com slug ${slug} não encontrada`);
        return res.status(404).json({ error: "Barbearia não encontrada" });
      }
      
      const services = servicesStore.filter(s => s.barbershopId === shop.id && s.active);
      console.log(`📋 Fetching ${services.length} services for barbershop ${shop.name} (${slug})`);
      res.json(services);
    } catch (err) {
      console.error("Error fetching services:", err);
      res.status(500).json({ error: "Erro ao carregar serviços" });
    }
  });

  // GET /api/services/:barbershopId - Get services for barbershop (legacy)
  app.get("/api/services/:barbershopId", (req, res) => {
    try {
      const { barbershopId } = req.params;
      const services = servicesStore.filter(s => s.barbershopId === barbershopId && s.active);
      console.log(`📋 Fetching ${services.length} services for barbershop ${barbershopId}`);
      res.json({ services });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch services" });
    }
  });

  // POST /api/services - Create new service
  app.post("/api/services", (req, res) => {
    try {
      const { barbershopId, name, price, durationMinutes, description } = req.body;
      
      if (!barbershopId || !name) {
        return res.status(400).json({ error: "barbershopId and name required" });
      }
      
      const newService = {
        id: `svc-${Math.random().toString(36).substr(2, 9)}`,
        barbershopId,
        name,
        price: price || 0,
        durationMinutes: durationMinutes || 30,
        description: description || "",
        active: true
      };
      
      servicesStore.push(newService);
      res.json({ success: true, service: newService });
    } catch (err) {
      res.status(500).json({ error: "Failed to create service" });
    }
  });

  // PUT /api/services/:id - Toggle service active status
  app.put("/api/services/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId, active } = req.body;
      
      if (!barbershopId || active === undefined) {
        return res.status(400).json({ error: "barbershopId and active required" });
      }
      
      const service = servicesStore.find(s => s.id === id && s.barbershopId === barbershopId);
      if (!service) {
        return res.status(404).json({ error: "Service not found" });
      }
      
      service.active = active;
      console.log(`🔄 Service ${id} active status: ${active}`);
      res.json({ success: true, service });
    } catch (err) {
      res.status(500).json({ error: "Failed to update service" });
    }
  });

  // DELETE /api/services/:id - Delete service
  app.delete("/api/services/:id", (req, res) => {
    try {
      const { id } = req.params;
      const { barbershopId } = req.body;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      const service = servicesStore.find(s => s.id === id && s.barbershopId === barbershopId);
      if (!service) {
        return res.status(404).json({ error: "Service not found" });
      }
      
      service.active = false;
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

  return httpServer;
}
