import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { UAS } from './types';
import { useAudio } from './hooks/useAudio';
import CircularTimer from './CircularTimer';
import { Plus, Edit2, Upload, Download } from 'lucide-react'; // Using lucide-react for icons

// Initial data, will be managed in state
const initialUasData: UAS[] = [
  { id: '1', name: 'DJI Mavic 3', duration: 28 },
  { id: '2', name: 'Autel Evo II', duration: 35 },
  { id: '3', name: 'Parrot Anafi', duration: 25 },
];

const App: React.FC = () => {
  const [uasList, setUasList] = useState<UAS[]>(initialUasData);
  const [selectedUASId, setSelectedUASId] = useState<string | null>(initialUasData.length > 0 ? initialUasData[0].id : null);
  
  const selectedUAS = useMemo(() => uasList.find(u => u.id === selectedUASId) || null, [uasList, selectedUASId]);

  const [duration, setDuration] = useState((selectedUAS?.duration || 0) * 60);
  const [remainingTime, setRemainingTime] = useState(duration);
  const [isActive, setIsActive] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingUAS, setEditingUAS] = useState<UAS | null>(null);
  const [formState, setFormState] = useState({ name: '', duration: '' });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const { playBeeps, startContinuousBeep, stopContinuousBeep, unlockAudio, playSingleBeep } = useAudio();

  // Effect to update timer when selected UAS changes
  useEffect(() => {
    if (selectedUAS) {
      const newDuration = selectedUAS.duration * 60;
      setDuration(newDuration);
      setRemainingTime(newDuration);
      setIsActive(false);
      stopContinuousBeep();
    } else {
      // Handle case where no UAS is selected
      setDuration(0);
      setRemainingTime(0);
      setIsActive(false);
      // Try to select the first available UAS if the current one is removed
      if (uasList.length > 0) {
        setSelectedUASId(uasList[0].id);
      } else {
        setSelectedUASId(null);
      }
    }
  }, [selectedUAS, uasList, stopContinuousBeep]);

  // Effect for timer countdown and beeps
  useEffect(() => {
    let interval: number | null = null;
    if (isActive && remainingTime > 0) {
      interval = window.setInterval(() => {
        setRemainingTime((time) => time - 1);
      }, 1000);
    } else if (remainingTime === 0 && isActive) {
      setIsActive(false);
      startContinuousBeep();
    }
    
    // Check for minute-based beeps, but not during the final countdown
    if(isActive && duration > remainingTime && (duration - remainingTime) % 60 === 0 && remainingTime > 10) {
        const minutesPassed = (duration - remainingTime) / 60;
        playBeeps(minutesPassed);
    }

    // Beep every second for the last 10 seconds
    if (isActive && remainingTime <= 10 && remainingTime > 0) {
      playSingleBeep(150, 660); // Use a slightly higher pitch for urgency
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isActive, remainingTime, duration, playBeeps, startContinuousBeep, playSingleBeep]);


  // --- CRUD and Modal Logic ---
  const handleOpenModal = (uas: UAS | null = null) => {
    setEditingUAS(uas);
    setFormState({
      name: uas ? uas.name : '',
      duration: uas ? String(uas.duration) : '',
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingUAS(null);
    setFormState({ name: '', duration: '' });
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = formState.name.trim();
    const duration = parseInt(formState.duration, 10);

    if (!name || isNaN(duration) || duration < 0) {
      alert('Per favore, inserisci un nome valido e una durata non negativa.');
      return;
    }

    if (editingUAS) {
      // Update
      setUasList(uasList.map(u => u.id === editingUAS.id ? { ...u, name, duration } : u));
    } else {
      // Create
      const newUAS: UAS = { id: Date.now().toString(), name, duration };
      setUasList([...uasList, newUAS]);
    }
    handleCloseModal();
  };
  
  // --- File Management ---
  const handleSaveToFile = () => {
    const dataStr = JSON.stringify(uasList, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement("a");
    link.download = "FLYTIME.json";
    link.href = url;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleLoadFromFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result;
        if (typeof text !== 'string') throw new Error("File could not be read");
        const parsedData = JSON.parse(text);
        
        // Basic validation
        if (Array.isArray(parsedData) && parsedData.every(item => 'id' in item && 'name' in item && 'duration' in item)) {
          setUasList(parsedData);
          setSelectedUASId(parsedData.length > 0 ? parsedData[0].id : null);
        } else {
          throw new Error("Invalid file format");
        }
      } catch (error) {
        console.error("Failed to load or parse file:", error);
        alert("Errore: Il file non è valido o è corrotto.");
      }
    };
    reader.readAsText(file);
    event.target.value = ''; // Reset input to allow loading the same file again
  };


  // --- Timer Controls ---
  const handleStartStop = useCallback(() => {
    unlockAudio();
    if (isActive) {
      // Interrompi: ferma e resetta il timer alla durata iniziale
      setIsActive(false);
      setRemainingTime(duration);
    } else if (remainingTime > 0) {
      // Avvia: fa partire il timer
      setIsActive(true);
    }
  }, [isActive, remainingTime, duration, unlockAudio]);
  
  const handleTerminateFlight = useCallback(() => {
    setIsActive(false);
    setRemainingTime(duration);
    stopContinuousBeep();
  }, [duration, stopContinuousBeep]);

  const handleUASChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedUASId(event.target.value);
  };

  const strokeColor = remainingTime === 0 ? "text-red-500" : isActive ? "text-green-400" : "text-cyan-400";
  const pulseClass = remainingTime === 0 ? 'animate-pulse' : '';

  return (
    <div className="bg-slate-900 text-white min-h-screen flex flex-col items-center p-4 sm:p-8 font-sans">
      <header className="text-center mb-10">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">TEMPO di VOLO UAS</h1>
        <p className="text-slate-400 mt-2">Gestisci la tua flotta e monitora i tempi di volo.</p>
      </header>
      
      <main className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* UAS Management Panel */}
        <div className="bg-slate-800 p-6 rounded-lg shadow-2xl">
          <div className="flex justify-between items-center mb-4 gap-2 flex-wrap">
            <h2 className="text-2xl font-semibold">Flotta UAS</h2>
            <div className='flex gap-2 flex-wrap'>
              <input type="file" ref={fileInputRef} onChange={handleLoadFromFile} accept=".json" className="hidden" />
              <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
                <Upload size={16} />
                <span>Carica</span>
              </button>
               <button onClick={handleSaveToFile} className="flex items-center gap-2 bg-gray-600 hover:bg-gray-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
                <Download size={16} />
                <span>Salva</span>
              </button>
              <button onClick={() => handleOpenModal()} className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold py-2 px-3 rounded-lg transition-colors text-sm">
                <Plus size={16} />
                <span>Aggiungi</span>
              </button>
            </div>
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
            {uasList.length > 0 ? uasList.map(uas => (
              <div key={uas.id} className="bg-slate-700 p-3 rounded-lg flex justify-between items-center">
                <div>
                  <p className="font-semibold">{uas.name || '(Nessun nome)'}</p>
                  <p className="text-sm text-slate-400">Durata: {uas.duration} min</p>
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={() => handleOpenModal(uas)} className="text-slate-400 hover:text-yellow-400 transition-colors"><Edit2 size={18}/></button>
                </div>
              </div>
            )) : (
              <p className="text-slate-500 text-center py-8">Nessun UAS nella flotta. Aggiungine uno o carica un file per iniziare.</p>
            )}
          </div>
        </div>

        {/* Timer Panel */}
        <div className="bg-slate-800 p-6 rounded-lg shadow-2xl flex flex-col items-center justify-start">
            <h2 className="text-2xl font-semibold mb-4">Timer di Volo</h2>
            {uasList.length > 0 ? (
            <>
                <div className="w-full max-w-xs mb-6">
                    <label htmlFor="uas-select" className="sr-only">Seleziona UAS</label>
                    <select 
                        id="uas-select" 
                        value={selectedUASId || ''} 
                        onChange={handleUASChange}
                        className="w-full p-3 bg-slate-700 border border-slate-600 rounded-lg text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    >
                        {uasList.map(uas => (
                        <option key={uas.id} value={uas.id}>
                            {uas.name || `UAS ID: ${uas.id.slice(-4)}`}
                        </option>
                        ))}
                    </select>
                </div>

                <CircularTimer 
                    duration={duration} 
                    remainingTime={remainingTime} 
                    strokeClassName={strokeColor} 
                    textClassName={pulseClass} 
                />

                <div className="mt-6 flex flex-col items-center gap-4 w-full max-w-xs">
                    {remainingTime > 0 ? (
                        <button 
                            onClick={handleStartStop} 
                            className={`w-full text-xl font-bold py-3 px-6 rounded-lg transition-transform transform hover:scale-105 ${isActive ? 'bg-yellow-500 hover:bg-yellow-600' : 'bg-green-600 hover:bg-green-700'}`}
                        >
                            {isActive ? 'INTERROMPI' : 'AVVIA TIMER'}
                        </button>
                    ) : (
                        <button 
                            onClick={handleTerminateFlight}
                            className="w-full text-xl font-bold py-3 px-6 rounded-lg bg-red-600 hover:bg-red-700 transition-transform transform hover:scale-105 animate-pulse"
                        >
                            TERMINA IL VOLO
                        </button>
                    )}
                </div>
            </>
            ) : (
                 <div className="flex flex-col items-center justify-center h-full text-slate-500">
                    <p>Aggiungi un UAS alla flotta</p>
                    <p>per avviare il timer.</p>
                </div>
            )}
        </div>
      </main>

      {/* Modal for Add/Edit UAS */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
          <div className="bg-slate-800 p-8 rounded-lg shadow-2xl w-full max-w-md m-4">
            <h3 className="text-2xl font-bold mb-6">{editingUAS ? 'Modifica UAS' : 'Aggiungi Nuovo UAS'}</h3>
            <form onSubmit={handleFormSubmit}>
              <div className="mb-4">
                <label htmlFor="uas-name" className="block text-sm font-medium text-slate-300 mb-1">Nome UAS</label>
                <input
                  type="text"
                  id="uas-name"
                  value={formState.name}
                  onChange={(e) => setFormState({...formState, name: e.target.value})}
                  className="w-full p-2 bg-slate-700 border border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  required
                />
              </div>
              <div className="mb-6">
                <label htmlFor="uas-duration" className="block text-sm font-medium text-slate-300 mb-1">Durata Volo (minuti)</label>
                <input
                  type="number"
                  id="uas-duration"
                  value={formState.duration}
                  onChange={(e) => setFormState({...formState, duration: e.target.value})}
                  className="w-full p-2 bg-slate-700 border border-slate-600 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  required
                  min="0"
                />
              </div>
              <div className="flex justify-end gap-4">
                <button type="button" onClick={handleCloseModal} className="py-2 px-4 bg-slate-600 hover:bg-slate-500 rounded-lg transition-colors">Annulla</button>
                <button type="submit" className="py-2 px-4 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-lg transition-colors">{editingUAS ? 'Salva Modifiche' : 'Aggiungi UAS'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;