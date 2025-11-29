import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

export function useAgendaUpdates(barbershopId: string, onNewAppointment: () => void) {
  const lastAppointmentCountRef = useRef<number>(0);
  const lastAppointmentIdsRef = useRef<Set<string>>(new Set());
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isInitializedRef = useRef<boolean>(false);
  const { appointments: storeAppointments, setAppointments } = useStore();

  useEffect(() => {
    if (!barbershopId) return;

    const checkForNewAppointments = async () => {
      try {
        // Fetch latest appointments from server
        const response = await fetch("/api/appointments");
        if (!response.ok) return;

        const data = await response.json();
        const appointments: any[] = data.appointments || [];
        const newIds = appointments.map((a: any): string => a.id);

        // Update store with fresh data
        setAppointments(appointments);

        // Initialize on first run - just store current state
        if (!isInitializedRef.current) {
          lastAppointmentCountRef.current = appointments.length;
          newIds.forEach(id => lastAppointmentIdsRef.current.add(id));
          isInitializedRef.current = true;
          return;
        }

        // Check for new appointments that we haven't seen before
        let hasNewAppointment = false;
        for (const id of newIds) {
          if (!lastAppointmentIdsRef.current.has(id)) {
            hasNewAppointment = true;
            lastAppointmentIdsRef.current.add(id);
          }
        }

        // Also check if count increased (in case of local changes)
        const currentCount = appointments.length;
        if (currentCount > lastAppointmentCountRef.current) {
          hasNewAppointment = true;
        }
        lastAppointmentCountRef.current = currentCount;

        // Trigger notification if new appointment found
        if (hasNewAppointment) {
          console.log("🔔 Novo agendamento detectado!");
          playNotificationSound();
          onNewAppointment();
        }
      } catch (err) {
        console.error("Erro ao verificar agendamentos:", err);
      }
    };

    // Initialize on mount
    checkForNewAppointments();

    // Poll every 2 seconds for new appointments
    pollingIntervalRef.current = setInterval(checkForNewAppointments, 2000);

    // Also listen for storage events (works between tabs)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "barberpro-storage-v4" && e.newValue) {
        checkForNewAppointments();
      }
    };

    window.addEventListener("storage", handleStorageChange);

    return () => {
      if (pollingIntervalRef.current) {
        clearInterval(pollingIntervalRef.current);
      }
      window.removeEventListener("storage", handleStorageChange);
    };
  }, [barbershopId, onNewAppointment]);
}

function playNotificationSound() {
  try {
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const gain = audioContext.createGain();
    gain.connect(audioContext.destination);

    // Main loud alert sound - higher frequency, longer duration
    const osc1 = audioContext.createOscillator();
    osc1.frequency.value = 1200;
    osc1.connect(gain);
    
    gain.gain.setValueAtTime(0.8, audioContext.currentTime); // MAX VOLUME
    gain.gain.exponentialRampToValueAtTime(0.6, audioContext.currentTime + 0.15);
    
    osc1.start(audioContext.currentTime);
    osc1.stop(audioContext.currentTime + 0.15);

    // Second beep - even louder
    const osc2 = audioContext.createOscillator();
    osc2.frequency.value = 1500;
    osc2.connect(gain);
    
    gain.gain.setValueAtTime(0.9, audioContext.currentTime + 0.2); // ULTRA MAX
    gain.gain.exponentialRampToValueAtTime(0.7, audioContext.currentTime + 0.35);
    
    osc2.start(audioContext.currentTime + 0.2);
    osc2.stop(audioContext.currentTime + 0.35);

    // Third beep - final alert
    const osc3 = audioContext.createOscillator();
    osc3.frequency.value = 1000;
    osc3.connect(gain);
    
    gain.gain.setValueAtTime(0.8, audioContext.currentTime + 0.4);
    gain.gain.exponentialRampToValueAtTime(0.5, audioContext.currentTime + 0.55);
    
    osc3.start(audioContext.currentTime + 0.4);
    osc3.stop(audioContext.currentTime + 0.55);
  } catch (e) {
    console.error("Erro ao tocar som:", e);
  }
}
