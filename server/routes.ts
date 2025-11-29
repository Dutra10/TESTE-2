import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer } from "ws";
import { storage } from "./storage";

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

  // put application routes here
  // prefix all routes with /api

  // use storage to perform CRUD operations on the storage interface
  // e.g. storage.insertUser(user) or storage.getUserByUsername(username)

  // Get all appointments - return from in-memory store
  app.get("/api/appointments", (req, res) => {
    try {
      // For now, return empty array since storage is in-memory client-side
      // In production, this would fetch from database
      res.json({ appointments: [] });
    } catch (err) {
      res.status(500).json({ error: "Failed to fetch appointments" });
    }
  });

  return httpServer;
}
