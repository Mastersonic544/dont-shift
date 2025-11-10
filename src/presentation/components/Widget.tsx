import React, { useEffect, useRef } from 'react';
import { Task } from '../../domain/entities/Task';
import { Timer } from '../../domain/entities/Timer';
import '../styles/Widget.css';
// Import shift symbol image - path relative to project root
const shiftSymbol = new URL('../../../assets/shiftSymbol.png', import.meta.url).href;

interface WidgetProps {
  timer: Timer;
  tasks: Task[];
  onOpen: () => void;
  isHidden?: boolean;
}

export const Widget: React.FC<WidgetProps> = ({ timer, tasks, onOpen, isHidden = false }) => {
  const widgetRef = useRef<HTMLDivElement>(null);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  useEffect(() => {
    // Send widget bounds to main process
    if (widgetRef.current && window.electronAPI) {
      const updateBounds = () => {
        const rect = widgetRef.current!.getBoundingClientRect();
        window.electronAPI!.updateWidgetBounds({
          x: rect.left,
          y: rect.top,
          width: rect.width,
          height: rect.height,
        });
      };

      updateBounds();
      // Update bounds on window resize
      window.addEventListener('resize', updateBounds);
      return () => window.removeEventListener('resize', updateBounds);
    }
  }, []);

  return (
    <div 
      ref={widgetRef}
      className={`widget ${isHidden ? 'widget-hidden' : ''}`}
      onClick={onOpen}
      title="Shift + Alt + ← left arrow key"
    >
      <div className="widget-icon">
        {/* Shift arrow icon using PNG image */}
        <img 
          src={shiftSymbol} 
          alt="Shift key symbol" 
          className="shift-icon-img"
        />
      </div>
      <div className="widget-timer">SHIFT</div>
      <div className="widget-tasks">
        {tasks.slice(0, 3).map((task) => (
          <div key={task.id} className="widget-task">
            <span className={task.isChecked ? 'checked' : ''}>
              {task.text.length > 20 ? task.text.substring(0, 20) + '...' : task.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
