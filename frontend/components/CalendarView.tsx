import { format, addDays, startOfWeek, isSameDay } from 'date-fns';

interface Group {
  id: string;
  name: string;
  members: Array<{
    id: string;
    name: string;
    picture?: string;
  }>;
}

interface FreeSlot {
  start: string;
  end: string;
  duration: number;
}

interface CalendarViewProps {
  group: Group;
  freeSlots: FreeSlot[];
  loading: boolean;
}

export default function CalendarView({ group, freeSlots, loading }: CalendarViewProps) {
  const today = new Date();
  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  // Mock events for visualization
  const mockEvents = [
    { 
      id: '1', 
      title: 'Work Meeting', 
      start: new Date(today.getTime() + 24 * 60 * 60 * 1000), // Tomorrow
      duration: 2, 
      userId: '1',
      color: 'bg-blue-200'
    },
    { 
      id: '2', 
      title: 'Gym Session', 
      start: new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000), // Day after tomorrow
      duration: 1.5, 
      userId: '2',
      color: 'bg-green-200'
    },
    { 
      id: '3', 
      title: 'Doctor Appointment', 
      start: new Date(today.getTime() + 3 * 24 * 60 * 60 * 1000),
      duration: 1, 
      userId: '3',
      color: 'bg-yellow-200'
    }
  ];

  const getFreeSlotForDay = (day: Date) => {
    return freeSlots.find(slot => isSameDay(new Date(slot.start), day));
  };

  const getEventsForDay = (day: Date) => {
    return mockEvents.filter(event => isSameDay(event.start, day));
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: 'white' }}>
        <div className="animate-pulse">
          <div className="grid grid-cols-7 gap-1 mb-1">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {[...Array(7)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-100 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'white' }}>
      {/* Calendar Grid */}
      <div>
        {/* Day Headers */}
        <div className="grid grid-cols-7 gap-1 mb-1">
          {weekDays.map((day, index) => (
            <div key={index} className="text-center py-2" style={{ backgroundColor: '#f0ebd8', borderBottom: '2px solid #3e5c76' }}>
              <div className="text-sm font-medium" style={{ color: '#0d1321' }}>
                {format(day, 'EEE')}
              </div>
              <div className="text-lg font-bold" style={{ color: '#0d1321' }}>
                {format(day, 'd')}
              </div>
            </div>
          ))}
        </div>

        {/* Calendar Days */}
        <div className="grid grid-cols-7 gap-1">
          {weekDays.map((day, index) => {
            const dayEvents = getEventsForDay(day);
            const freeSlot = getFreeSlotForDay(day);
            const isToday = isSameDay(day, today);
            
            return (
              <div key={index} className="min-h-32 p-2 relative" style={{
                backgroundColor: 'white',
                border: isToday ? '2px solid #1d2d44' : '1px solid #3e5c76'
              }}>
                {/* Free Time Slot */}
                {freeSlot && (
                  <div className="mb-1">
                    <div className="p-1 rounded text-xs" style={{ backgroundColor: '#f0ebd8', border: '1px solid #3e5c76' }}>
                      <div className="font-medium" style={{ color: '#1d2d44' }}>
                        🎉 Everyone Free!
                      </div>
                      <div style={{ color: '#3e5c76' }}>
                        {format(new Date(freeSlot.start), 'h:mm a')} - {format(new Date(freeSlot.end), 'h:mm a')}
                      </div>
                    </div>
                  </div>
                )}

                {/* Busy Events */}
                <div className="space-y-1">
                  {dayEvents.map((event) => (
                    <div
                      key={event.id}
                      className="p-1 rounded text-xs"
                      style={{ backgroundColor: '#1d2d44', borderLeft: '2px solid #3e5c76', color: '#f0ebd8' }}
                    >
                      <div className="font-medium">{event.title}</div>
                      <div style={{ color: '#f0ebd8', opacity: 0.8 }}>
                        {format(event.start, 'h:mm a')} - {event.duration}h
                      </div>
                    </div>
                  ))}
                </div>

                {/* Open day indicator */}
                {dayEvents.length === 0 && !freeSlot && (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-xs text-center" style={{ color: '#3e5c76' }}>
                      <div>Open day</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}