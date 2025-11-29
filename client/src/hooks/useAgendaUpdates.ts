import { useEffect, useRef } from "react";

export function useAgendaUpdates(barbershopId: string, onNewAppointment: () => void) {
  const lastAppointmentCountRef = useRef<number>(0);
  const lastAppointmentIdsRef = useRef<Set<string>>(new Set());
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!barbershopId) return;

    const checkForNewAppointments = () => {
      try {
        const stored = localStorage.getItem("barberpro-storage-v4");
        if (!stored) return;

        const data = JSON.parse(stored);
        const appointments = data.state?.appointments || [];
        const newIds = appointments.map((a: any) => a.id);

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
  // Create a simple beep sound using Web Audio API
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  // Notification sound: two quick beeps
  oscillator.frequency.value = 800;
  gain.gain.setValueAtTime(0.3, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);

  oscillator.start(audioContext.currentTime);
  oscillator.stop(audioContext.currentTime + 0.1);

  // Second beep
  const oscillator2 = audioContext.createOscillator();
  oscillator2.connect(gain);
  oscillator2.frequency.value = 1000;
  gain.gain.setValueAtTime(0.3, audioContext.currentTime + 0.15);
  gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.25);

  oscillator2.start(audioContext.currentTime + 0.15);
  oscillator2.stop(audioContext.currentTime + 0.25);
}
