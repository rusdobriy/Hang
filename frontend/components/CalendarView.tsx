import { format, addDays, startOfWeek, isSameDay } from 'date-fns';

const memberColors = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
  '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B88B', '#A9DFBF'
];

function getMemberColor(userId: string, index: number): string {
  const hash = userId.charCodeAt(0) + userId.charCodeAt(userId.length - 1);
  return memberColors[(hash + index) % memberColors.length];
}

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
  events?: any[];
  loading: boolean;
}

export default function CalendarView({ group, freeSlots, events = [], loading }: CalendarViewProps) {
  const today = new Date();
  const weekStart = startOfWeek(today);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  
  // Generate hours from 7am to 11pm (7 to 23)
  const hours = Array.from({ length: 17 }, (_, i) => i + 7);
  
  const getFreeSlotForDay = (day: Date) => {
    return freeSlots.find(slot => isSameDay(new Date(slot.start), day));
  };

  const getEventsForDay = (day: Date) => {
    return events.filter(event => {
      const eventStart = new Date(event.start);
      return isSameDay(eventStart, day);
    }).sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime());
  };

  const getEventsForCell = (day: Date, hour: number) => {
    const dayEvents = getEventsForDay(day);
    return dayEvents.filter(event => {
      const eventStart = new Date(event.start);
      const eventEnd = new Date(event.end);
      
      // Handle all-day events (dates without time)
      if (isNaN(eventStart.getHours())) {
        return hour >= 9; // All-day events start from 9am in our view
      }
      
      const cellStart = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour);
      const cellEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), hour + 1);
      return eventStart < cellEnd && eventEnd > cellStart;
    });
  };

  const getEventSpan = (event: any) => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    const durationHours = (end.getTime() - start.getTime()) / (1000 * 60 * 60);
    // Ensure events are at least 1 hour tall (24px)
    return Math.max(1, Math.ceil(durationHours));
  };
  
  const getEventHeight = (event: any) => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    const durationMinutes = (end.getTime() - start.getTime()) / (1000 * 60);
    // Calculate pixel height: 48px per hour = 0.8px per minute
    const calculatedHeight = (durationMinutes / 60) * 48;
    return calculatedHeight; // No minimum, use actual duration
  };

  const getEventStartHour = (event: any) => {
    return new Date(event.start).getHours();
  };

  const getEventTimeDisplay = (event: any) => {
    const start = new Date(event.start);
    const end = new Date(event.end);
    const startStr = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const endStr = end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return `${startStr} - ${endStr}`;
  };

  if (loading) {
    return (
      <div style={{ backgroundColor: 'white', overflow: 'auto' }}>
        <div className="animate-pulse inline-block">
          <div className="grid gap-1" style={{ gridTemplateColumns: '60px repeat(7, 1fr)' }}>
            {/* Time column header */}
            <div style={{ width: '60px' }}></div>
            {/* Day headers */}
            {[...Array(7)].map((_, i) => (
              <div key={i} className="h-16 bg-gray-200 rounded"></div>
            ))}
          </div>
          {[...Array(13)].map((_, hourIdx) => (
            <div key={hourIdx} className="grid gap-1" style={{ gridTemplateColumns: '60px repeat(7, 1fr)' }}>
              <div className="h-12 bg-gray-200"></div>
              {[...Array(7)].map((_, i) => (
                <div key={i} className="h-12 bg-gray-100 rounded"></div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ backgroundColor: 'white', overflow: 'hidden', maxHeight: '100%', border: '2px solid #0d1321', borderRadius: '8px' }}>
      {/* Calendar Grid with Time Slots */}
      <div className="inline-block" style={{ minWidth: '100%' }}>
        {/* Header Row */}
        <div className="grid" style={{ gap: '0px', gridTemplateColumns: '60px repeat(7, 1fr)' }}>
          {/* Time column header */}
          <div style={{ width: '60px' }}></div>
          
          {/* Day Headers */}
          {weekDays.map((day, index) => {
            const isToday = isSameDay(day, today);
            return (
              <div
                key={index}
                className="text-center py-2"
                style={{
                  backgroundColor: '#f0ebd8',
                  borderBottom: '2px solid #3e5c76',
                  borderRight: index < 6 ? '1px solid #3e5c76' : 'none',
                  fontWeight: isToday ? 'bold' : 'normal',
                }}
              >
                <div className="text-sm font-medium" style={{ color: '#0d1321' }}>
                  {format(day, 'EEE')}
                </div>
                <div className="text-lg font-bold" style={{ color: '#0d1321' }}>
                  {format(day, 'd')}
                </div>
              </div>
            );
          })}
        </div>

        {/* Hour Rows */}
        {hours.map((hour, hourIdx) => {
                const hourLabel = hour === 0 ? '12am' : hour < 12 ? `${hour}am` : hour === 12 ? '12pm' : `${hour - 12}pm`;
          return (
            <div key={hour} className="grid" style={{ gap: '0px', gridTemplateColumns: '60px repeat(7, 1fr)' }}>
              {/* Time Label */}
              <div
                style={{
                  width: '60px',
                  padding: '8px',
                  backgroundColor: '#f0ebd8',
                  borderRight: '1px solid #3e5c76',
                  borderBottom: hourIdx < hours.length - 1 ? '1px solid #3e5c76' : '2px solid #0d1321',
                  textAlign: 'center',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  color: '#0d1321',
                }}
              >
                {hourLabel}
              </div>

              {/* Day Cells */}
              {weekDays.map((day, dayIdx) => {
                const isToday = isSameDay(day, today);
                const events = getEventsForCell(day, hour);
                const eventsToDisplay = events.filter(event => {
                  const eventStartHour = getEventStartHour(event);
                  return eventStartHour === hour; // Only show if event starts in this hour
                });
                
                // Check if this hour is in working hours (9am-9pm) and has no events
                const isWorkingHour = hour >= 9 && hour < 21;
                const hasNoEvents = events.length === 0;
                const isFreeSlot = isWorkingHour && hasNoEvents;
                
                // Get all users' emails who have events overlapping this hour
                const occupiedEmails = events.map(e => e.userEmail).filter((v, i, a) => a.indexOf(v) === i);

                return (
                  <div
                    key={`${dayIdx}-${hour}`}
                    style={{
                      minHeight: '48px',
                      padding: '0',
                      backgroundColor: isFreeSlot ? 'rgba(34, 197, 94, 0.15)' : 'white',
                      border: isToday ? '2px solid #1d2d44' : '1px solid #3e5c76',
                      borderRight: dayIdx < 6 ? '1px solid #3e5c76' : '2px solid #0d1321',
                      borderBottom: hourIdx < hours.length - 1 ? '1px solid #3e5c76' : '2px solid #0d1321',
                      position: 'relative',
                      display: 'flex',
                      flexDirection: 'column',
                      overflow: 'visible',
                    }}
                  >
                    {/* Show occupied block if there are any events starting in this hour */}
                    {events.length > 0 && eventsToDisplay.length > 0 && (() => {
                      const event = eventsToDisplay[0];
                      const eventHeight = getEventHeight(event);
                      const startTime = new Date(event.start);
                      const endTime = new Date(event.end);
                      
                      // Calculate offset from top of cell if event starts mid-hour
                      const startMinutes = startTime.getMinutes();
                      const topOffset = (startMinutes / 60) * 48; // 48px per hour
                      
                      console.log(`Event: ${event.title}, Start: ${startTime.toLocaleString()}, End: ${endTime.toLocaleString()}, Height: ${eventHeight}px, TopOffset: ${topOffset}px`);
                      
                      return (
                        <div
                          style={{
                            position: 'absolute',
                            top: `${topOffset}px`,
                            left: 0,
                            right: 0,
                            height: `${eventHeight}px`,
                            backgroundColor: '#0d1321',
                            color: 'white',
                            padding: '4px',
                            display: 'flex',
                            flexDirection: 'column',
                            overflow: 'hidden',
                            zIndex: 10,
                          }}
                        >
                        {/* Event title */}
                        <div 
                          className="font-bold truncate" 
                          style={{ fontSize: '12px', lineHeight: '1.4', marginBottom: '4px' }}
                          title={eventsToDisplay[0].title}
                        >
                          {eventsToDisplay[0].title}
                        </div>
                        
                        {/* List all users' emails who are busy at this time */}
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          {occupiedEmails.map((userEmail, idx) => (
                            <div 
                              key={idx}
                              style={{ 
                                fontSize: '10px', 
                                lineHeight: '1.3',
                                opacity: 0.85,
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis'
                              }}
                              title={userEmail}
                            >
                              • {userEmail}
                            </div>
                          ))}
                        </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
