import { useState, useRef, useEffect } from 'react';
import { Clock, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

interface TimePickerProps {
  value?: string; // "HH:mm" or undefined
  onChange: (time: string | undefined) => void;
  className?: string;
}

export default function TimePicker({ value, onChange, className }: TimePickerProps) {
  const [open, setOpen] = useState(false);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);

  useEffect(() => {
    if (value) {
      const [h] = value.split(':').map(Number);
      setSelectedHour(h);
    } else {
      setSelectedHour(null);
    }
  }, [value, open]);

  const handleSelectMinute = (hour: number, minute: number) => {
    const time = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    onChange(time);
    setOpen(false);
    setSelectedHour(null);
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(undefined);
    setOpen(false);
  };

  const formatDisplay = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    const ampm = h >= 12 ? 'PM' : 'AM';
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    return `${h12}:${String(m).padStart(2, '0')} ${ampm}`;
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className={cn(
            "inline-flex items-center gap-1 text-xs rounded-md px-1.5 py-0.5 transition-colors",
            value
              ? "bg-primary/10 text-primary hover:bg-primary/20"
              : "text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted",
            className
          )}
          title={value ? `Scheduled at ${formatDisplay(value)}` : 'Set time'}
        >
          <Clock className="w-3 h-3" />
          {value ? (
            <>
              <span className="font-medium">{formatDisplay(value)}</span>
              <button onClick={handleClear} className="hover:text-destructive ml-0.5">
                <X className="w-2.5 h-2.5" />
              </button>
            </>
          ) : null}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" side="bottom">
        <div className="p-2">
          {selectedHour === null ? (
            <>
              <p className="text-xs font-medium text-muted-foreground px-1 mb-1.5">Hour</p>
              <div className="grid grid-cols-6 gap-1" style={{ maxWidth: 220 }}>
                {HOURS.map(h => {
                  const ampm = h >= 12 ? 'PM' : 'AM';
                  const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
                  const isActive = value && parseInt(value.split(':')[0]) === h;
                  return (
                    <button
                      key={h}
                      onClick={() => setSelectedHour(h)}
                      className={cn(
                        "text-xs py-1.5 px-1 rounded-md transition-colors text-center",
                        isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      )}
                    >
                      {h12}<span className="text-[9px] ml-0.5 opacity-60">{ampm}</span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-1.5">
                <button onClick={() => setSelectedHour(null)} className="text-xs text-muted-foreground hover:text-foreground">← Back</button>
                <p className="text-xs font-medium text-muted-foreground">
                  {selectedHour === 0 ? 12 : selectedHour > 12 ? selectedHour - 12 : selectedHour}
                  {selectedHour >= 12 ? ' PM' : ' AM'} : ??
                </p>
              </div>
              <div className="grid grid-cols-4 gap-1" style={{ maxWidth: 180 }}>
                {MINUTES.map(m => {
                  const isActive = value === `${String(selectedHour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                  return (
                    <button
                      key={m}
                      onClick={() => handleSelectMinute(selectedHour, m)}
                      className={cn(
                        "text-xs py-1.5 px-2 rounded-md transition-colors",
                        isActive ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                      )}
                    >
                      :{String(m).padStart(2, '0')}
                    </button>
                  );
                })}
              </div>
            </>
          )}
          {value && (
            <Button variant="ghost" size="sm" className="w-full mt-2 text-xs text-destructive" onClick={handleClear}>
              Clear time
            </Button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
