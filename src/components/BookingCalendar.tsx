import React, { useState, useEffect } from 'react';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays, eachDayOfInterval, isBefore, startOfDay } from 'date-fns';
import { ChevronLeft, ChevronRight, Clock, Calendar as CalendarIcon, Plus, X, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Slot {
  id?: number;
  seller_id: number;
  start_time: string;
  end_time: string;
  status: 'available' | 'blocked';
}

interface Booking {
  id: number;
  start_time: string;
  end_time: string;
  status: string;
  finder_name?: string;
}

interface BookingCalendarProps {
  sellerId: number;
  mode: 'seller' | 'finder';
  onBookingComplete?: () => void;
  currentUserId?: number;
}

export const BookingCalendar: React.FC<BookingCalendarProps> = ({ sellerId, mode, onBookingComplete, currentUserId }) => {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [newSlot, setNewSlot] = useState({ start: '09:00', end: '10:00' });

  useEffect(() => {
    fetchData();
  }, [sellerId]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [slotsRes, bookingsRes] = await Promise.all([
        fetch(`/api/availability/${sellerId}`),
        fetch(`/api/bookings/${sellerId}`)
      ]);
      const slotsData = await slotsRes.json();
      const bookingsData = await bookingsRes.json();
      setSlots(slotsData);
      setBookings(bookingsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between px-4 py-4 border-b border-white/10">
        <h2 className="text-xl font-light text-white">
          {format(currentMonth, 'MMMM yyyy')}
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-white/60" />
          </button>
          <button
            onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
            className="p-2 hover:bg-white/5 rounded-full transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-white/60" />
          </button>
        </div>
      </div>
    );
  };

  const renderDays = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return (
      <div className="grid grid-cols-7 mb-2">
        {days.map((day) => (
          <div key={day} className="text-center text-[10px] uppercase tracking-widest text-white/40 font-medium py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const calendarDays = eachDayOfInterval({ start: startDate, end: endDate });

    return (
      <div className="grid grid-cols-7 gap-px bg-white/5 border border-white/5 rounded-lg overflow-hidden">
        {calendarDays.map((day) => {
          const isSelected = isSameDay(day, selectedDate);
          const isCurrentMonth = isSameMonth(day, monthStart);
          const isPast = isBefore(day, startOfDay(new Date()));
          const daySlots = slots.filter(s => isSameDay(new Date(s.start_time), day));
          const hasSlots = daySlots.length > 0;

          return (
            <div
              key={day.toString()}
              onClick={() => !isPast && setSelectedDate(day)}
              className={`relative h-20 p-2 cursor-pointer transition-all ${
                !isCurrentMonth ? 'bg-black/40 text-white/20' : 'bg-black/20 text-white/80'
              } ${isSelected ? 'ring-1 ring-inset ring-white/40 bg-white/5' : 'hover:bg-white/5'} ${isPast ? 'cursor-not-allowed opacity-50' : ''}`}
            >
              <span className={`text-sm ${isSelected ? 'font-bold text-white' : ''}`}>
                {format(day, 'd')}
              </span>
              {hasSlots && (
                <div className="absolute bottom-2 left-2 flex space-x-1">
                  {daySlots.slice(0, 3).map((_, i) => (
                    <div key={i} className="w-1 h-1 rounded-full bg-white/40" />
                  ))}
                  {daySlots.length > 3 && <span className="text-[8px] text-white/40">+{daySlots.length - 3}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const handleAddSlot = async () => {
    const startDateTime = new Date(selectedDate);
    const [startH, startM] = newSlot.start.split(':');
    startDateTime.setHours(parseInt(startH), parseInt(startM));

    const endDateTime = new Date(selectedDate);
    const [endH, endM] = newSlot.end.split(':');
    endDateTime.setHours(parseInt(endH), parseInt(endM));

    try {
      const res = await fetch('/api/availability', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: sellerId,
          start_time: startDateTime.toISOString(),
          end_time: endDateTime.toISOString()
        })
      });
      if (res.ok) {
        setShowAddSlot(false);
        fetchData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteSlot = async (id: number) => {
    try {
      const res = await fetch(`/api/availability/${id}`, { method: 'DELETE' });
      if (res.ok) fetchData();
    } catch (e) {
      console.error(e);
    }
  };

  const handleBookSlot = async (slot: Slot) => {
    if (!currentUserId) return;
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          finder_id: currentUserId,
          seller_id: sellerId,
          start_time: slot.start_time,
          end_time: slot.end_time,
          notes: "Booked via profile calendar"
        })
      });
      if (res.ok) {
        alert("Booking request sent successfully!");
        fetchData();
        if (onBookingComplete) onBookingComplete();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const selectedDaySlots = slots.filter(s => isSameDay(new Date(s.start_time), selectedDate));
  const selectedDayBookings = bookings.filter(b => isSameDay(new Date(b.start_time), selectedDate));

  return (
    <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* Calendar Main */}
        <div className="lg:col-span-2 p-6 border-r border-white/10">
          {renderHeader()}
          <div className="mt-4">
            {renderDays()}
            {renderCells()}
          </div>
        </div>

        {/* Day Details / Slots */}
        <div className="p-6 bg-black/20">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-lg font-medium text-white">
                {format(selectedDate, 'EEEE')}
              </h3>
              <p className="text-sm text-white/40">
                {format(selectedDate, 'MMMM do')}
              </p>
            </div>
            {mode === 'seller' && (
              <button
                onClick={() => setShowAddSlot(true)}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-full transition-colors"
              >
                <Plus className="w-5 h-5 text-white" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            {selectedDaySlots.length === 0 && !showAddSlot && (
              <div className="text-center py-12">
                <CalendarIcon className="w-8 h-8 text-white/10 mx-auto mb-2" />
                <p className="text-sm text-white/20 italic">No slots available</p>
              </div>
            )}

            {showAddSlot && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-white/5 rounded-xl border border-white/10 space-y-4"
              >
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-1">Start</label>
                    <input
                      type="time"
                      value={newSlot.start}
                      onChange={(e) => setNewSlot({ ...newSlot, start: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-white/40"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase tracking-widest text-white/40 block mb-1">End</label>
                    <input
                      type="time"
                      value={newSlot.end}
                      onChange={(e) => setNewSlot({ ...newSlot, end: e.target.value })}
                      className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:ring-1 focus:ring-white/40"
                    />
                  </div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={handleAddSlot}
                    className="flex-1 bg-white text-black text-xs font-bold py-2 rounded-lg hover:bg-white/90 transition-colors"
                  >
                    Add Slot
                  </button>
                  <button
                    onClick={() => setShowAddSlot(false)}
                    className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <X className="w-4 h-4 text-white/60" />
                  </button>
                </div>
              </motion.div>
            )}

            <div className="space-y-2 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
              {selectedDaySlots.map((slot) => {
                const isBooked = bookings.some(b => 
                  new Date(b.start_time).getTime() === new Date(slot.start_time).getTime() && 
                  b.status !== 'cancelled'
                );

                return (
                  <div
                    key={slot.id}
                    className={`group flex items-center justify-between p-3 rounded-xl border transition-all ${
                      isBooked 
                        ? 'bg-white/5 border-white/5 opacity-60' 
                        : 'bg-white/5 border-white/10 hover:border-white/30'
                    }`}
                  >
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${isBooked ? 'bg-white/5' : 'bg-white/10'}`}>
                        <Clock className={`w-4 h-4 ${isBooked ? 'text-white/20' : 'text-white/60'}`} />
                      </div>
                      <div>
                        <p className="text-sm text-white font-medium">
                          {format(new Date(slot.start_time), 'h:mm a')} - {format(new Date(slot.end_time), 'h:mm a')}
                        </p>
                        <p className="text-[10px] text-white/40 uppercase tracking-wider">
                          {isBooked ? 'Reserved' : 'Available'}
                        </p>
                      </div>
                    </div>
                    
                    {mode === 'seller' ? (
                      <button
                        onClick={() => slot.id && handleDeleteSlot(slot.id)}
                        className="p-2 opacity-0 group-hover:opacity-100 hover:bg-red-500/20 rounded-lg transition-all"
                      >
                        <X className="w-4 h-4 text-red-400" />
                      </button>
                    ) : (
                      !isBooked && (
                        <button
                          onClick={() => handleBookSlot(slot)}
                          className="px-3 py-1.5 bg-white/10 hover:bg-white text-white hover:text-black text-[10px] font-bold rounded-lg transition-all"
                        >
                          Book
                        </button>
                      )
                    )}
                  </div>
                );
              })}
            </div>

            {mode === 'seller' && selectedDayBookings.length > 0 && (
              <div className="mt-8">
                <h4 className="text-[10px] uppercase tracking-widest text-white/40 mb-4">Confirmed Bookings</h4>
                <div className="space-y-2">
                  {selectedDayBookings.map((booking) => (
                    <div key={booking.id} className="p-3 bg-white/5 rounded-xl border border-white/10">
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-white font-medium">{booking.finder_name}</p>
                        <span className="text-[10px] px-2 py-0.5 bg-green-500/20 text-green-400 rounded-full uppercase tracking-wider">
                          {booking.status}
                        </span>
                      </div>
                      <p className="text-xs text-white/40 mt-1">
                        {format(new Date(booking.start_time), 'h:mm a')}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
