import { useEffect, useRef } from "react";

export function useAgendaUpdates(barbershopId: string, onNewAppointment: () => void) {
  const lastAppointmentCountRef = useRef<number>(0);

  useEffect(() => {
    if (!barbershopId) return;

    // Listen to localStorage changes (appointments are stored there)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "barberpro-storage-v4" && e.newValue) {
        try {
          const data = JSON.parse(e.newValue);
          const currentCount = data.state?.appointments?.length || 0;
          
          // If new appointment was added
          if (currentCount > lastAppointmentCountRef.current) {
            lastAppointmentCountRef.current = currentCount;
            playNotificationSound();
            onNewAppointment();
          }
        } catch (err) {
          console.error("Erro ao processar atualização:", err);
        }
      }
    };

    // Initialize counter
    const stored = localStorage.getItem("barberpro-storage-v4");
    if (stored) {
      try {
        const data = JSON.parse(stored);
        lastAppointmentCountRef.current = data.state?.appointments?.length || 0;
      } catch (e) {
        console.error("Erro ao inicializar:", e);
      }
    }

    window.addEventListener("storage", handleStorageChange);

    return () => {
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
