import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";

export function useAgendaUpdates(barbershopId: string, onNewAppointment: () => void) {
  const appointments = useStore((state) => state.appointments);
  const lastAppointmentIdsRef = useRef<Set<string>>(new Set());
  const isInitializedRef = useRef<boolean>(false);

  useEffect(() => {
    // Initialize on first run
    if (!isInitializedRef.current) {
      appointments.forEach((a) => lastAppointmentIdsRef.current.add(a.id));
      isInitializedRef.current = true;
      return;
    }

    // Check for new appointments
    const newAppointments = appointments.filter((a) => !lastAppointmentIdsRef.current.has(a.id));
    
    if (newAppointments.length > 0) {
      console.log("🔔 Novo agendamento detectado!");
      newAppointments.forEach((a) => lastAppointmentIdsRef.current.add(a.id));
      playNotificationSound();
      onNewAppointment();
    }
  }, [appointments, onNewAppointment]);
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
