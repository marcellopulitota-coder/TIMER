import { useRef, useCallback, useEffect } from 'react';

export const useAudio = () => {
    const audioCtx = useRef<AudioContext | null>(null);
    const continuousBeepInterval = useRef<number | null>(null);

    const getAudioContext = useCallback(() => {
        if (!audioCtx.current && typeof window !== 'undefined') {
            try {
                audioCtx.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            } catch (e) {
                console.error("Web Audio API is not supported in this browser", e);
            }
        }
        return audioCtx.current;
    }, []);

    // Funzione da chiamare alla prima interazione dell'utente per abilitare l'audio su iOS
    const unlockAudio = useCallback(() => {
        const ctx = getAudioContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().catch(console.error);
        }
    }, [getAudioContext]);


    useEffect(() => {
        return () => {
            if (continuousBeepInterval.current) {
                clearInterval(continuousBeepInterval.current);
            }
            if (audioCtx.current && audioCtx.current.state !== 'closed') {
                audioCtx.current.close().catch(console.error);
            }
        };
    }, []);

    const playSingleBeep = useCallback((duration = 150, frequency = 440) => {
        const ctx = getAudioContext();
        if (!ctx) return;

        if (ctx.state === 'suspended') {
            ctx.resume().catch(console.error);
        }

        const oscillator = ctx.createOscillator();
        const gainNode = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
        gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration / 1000);

        oscillator.connect(gainNode);
        gainNode.connect(ctx.destination);

        oscillator.start(ctx.currentTime);
        oscillator.stop(ctx.currentTime + duration / 1000);
    }, [getAudioContext]);


    const playBeeps = useCallback(async (count: number) => {
        for (let i = 0; i < count; i++) {
            playSingleBeep(150, 440);
            if (i < count - 1) {
                await new Promise(resolve => setTimeout(resolve, 350));
            }
        }
    }, [playSingleBeep]);

    const startContinuousBeep = useCallback(() => {
        if (continuousBeepInterval.current) {
            clearInterval(continuousBeepInterval.current);
        }
        continuousBeepInterval.current = window.setInterval(() => {
            playSingleBeep(100, 880);
        }, 1000);
    }, [playSingleBeep]);

    const stopContinuousBeep = useCallback(() => {
        if (continuousBeepInterval.current) {
            clearInterval(continuousBeepInterval.current);
            continuousBeepInterval.current = null;
        }
    }, []);

    return { playBeeps, startContinuousBeep, stopContinuousBeep, unlockAudio, playSingleBeep };
};