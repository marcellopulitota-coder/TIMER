import React from 'react';

interface CircularTimerProps {
  duration: number; // in seconds
  remainingTime: number; // in seconds
  strokeClassName?: string;
  textClassName?: string;
}

const CircularTimer: React.FC<CircularTimerProps> = ({ duration, remainingTime, strokeClassName = 'text-cyan-400', textClassName = '' }) => {
  const radius = 100;
  const stroke = 14;
  const normalizedRadius = radius - stroke;
  const circumference = normalizedRadius * 2 * Math.PI;

  const progress = duration > 0 ? Math.max(0, Math.min(1, remainingTime / duration)) : 0;
  const strokeDashoffset = circumference - progress * circumference;

  const minutes = Math.floor(Math.max(0, remainingTime) / 60);
  const seconds = Math.max(0, remainingTime) % 60;

  return (
    <div className="relative" style={{ width: radius * 2, height: radius * 2 }}>
      <svg
        height={radius * 2}
        width={radius * 2}
        className="-rotate-90"
      >
        {/* Background Circle */}
        <circle
          className="text-slate-700"
          stroke="currentColor"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
        {/* Progress Circle */}
        <circle
          className={`${strokeClassName} transition-stroke-dashoffset duration-1000 ease-linear`}
          stroke="currentColor"
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ 
            strokeDashoffset,
            transitionProperty: 'stroke-dashoffset, stroke',
          }}
          strokeLinecap="round"
          r={normalizedRadius}
          cx={radius}
          cy={radius}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col justify-center items-center">
        <span className={`text-5xl font-mono tracking-tighter ${strokeClassName} ${textClassName} transition-colors duration-500`}>
          {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
        </span>
        <span className="text-sm text-slate-400 mt-1 tracking-widest">
          MINUTI
        </span>
      </div>
    </div>
  );
};

export default CircularTimer;
