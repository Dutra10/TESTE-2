import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";

// In-memory store for appointments (acts as server-side state)
const appointmentsStore: any[] = [];
let appointmentIdCounter = 0;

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

  // GET /api/appointments - Get all PENDING appointments for specific barbershop
  app.get("/api/appointments", (req, res) => {
    try {
      const barbershopId = req.query.barbershopId as string;
      
      if (!barbershopId) {
        return res.status(400).json({ error: "barbershopId required" });
      }
      
      // CRITICAL: Only return appointments for THIS barbershop
      const appointments = appointmentsStore.filter(
        a => a.barbershopId === barbershopId && a.status === "pending"
      );
      
      console.log(`📋 Fetching pending appointments for ${barbershopId}: ${appointments.length} found`);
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

  return httpServer;
}
