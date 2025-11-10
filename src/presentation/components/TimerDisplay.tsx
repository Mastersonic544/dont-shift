import React, { useState } from 'react';
import { Timer } from '../../domain/entities/Timer';
import { Play, Pause, RotateCcw } from 'lucide-react';
import '../styles/TimerDisplay.css';

interface TimerDisplayProps {
  timer: Timer;
  onStart: () => void;
  onPause: () => void;
  onReset: () => void;
  onSetDuration?: (minutes: number) => void;
}

export const TimerDisplay: React.FC<TimerDisplayProps> = ({
  timer,
  onStart,
  onPause,
  onReset,
  onSetDuration,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editMinutes, setEditMinutes] = useState('25');

  const formatTime = (seconds: number): string => {
    // Handle invalid values
    if (isNaN(seconds) || seconds === undefined || seconds === null) {
      return '25:00'; // Default display
    }
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleTimeClick = () => {
    if (!timer.isRunning && onSetDuration) {
      const currentMinutes = Math.floor(timer.remaining / 60);
      setEditMinutes(currentMinutes.toString());
      setIsEditing(true);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value.replace(/\D/g, ''); // Only digits
    if (value === '' || (parseInt(value) >= 1 && parseInt(value) <= 999)) {
      setEditMinutes(value);
    }
  };

  const handleTimeSubmit = () => {
    const minutes = parseInt(editMinutes) || 25;
    if (onSetDuration) {
      onSetDuration(minutes);
    }
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleTimeSubmit();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  return (
    <div className="timer-display">
      {isEditing ? (
        <div className="timer-edit">
          <input
            type="text"
            value={editMinutes}
            onChange={handleTimeChange}
            onBlur={handleTimeSubmit}
            onKeyDown={handleKeyDown}
            className="timer-edit-input"
            autoFocus
            maxLength={3}
          />
          <span className="timer-edit-label">min</span>
        </div>
      ) : (
        <div 
          className={`timer-time ${!timer.isRunning && onSetDuration ? 'editable' : ''}`}
          onClick={handleTimeClick}
          title={!timer.isRunning && onSetDuration ? 'Click to edit duration' : ''}
        >
          {formatTime(timer.remaining)}
        </div>
      )}
      <div className="timer-controls">
        {timer.isRunning ? (
          <button onClick={onPause} className="control-button">
            <Pause size={20} />
            <span>Pause</span>
          </button>
        ) : (
          <button onClick={onStart} className="control-button">
            <Play size={20} />
            <span>Start</span>
          </button>
        )}
        <button onClick={onReset} className="control-button">
          <RotateCcw size={20} />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
};
