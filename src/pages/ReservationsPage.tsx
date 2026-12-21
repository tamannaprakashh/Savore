import { FormEvent, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, Clock, Users } from 'lucide-react';
import { DINING_VIEWS } from '../data/restaurantData';
import { DiningViewName, Reservation, SeatingPreference } from '../types';
import { generateBookingReference, saveReservation } from '../utils/storage';
import { MaisonMonogram } from '../components/MaisonMonogram';

interface ReservationsPageProps {
  initialSeating?: SeatingPreference;
  onBookingCreated: (reservations: Reservation[]) => void;
}

const LUNCH_SLOTS = ['12:00 PM', '12:30 PM', '1:00 PM', '1:30 PM', '2:00 PM'];
const DINNER_SLOTS = ['5:30 PM', '6:00 PM', '6:30 PM', '7:00 PM', '7:30 PM', '8:00 PM', '8:30 PM', '9:00 PM', '9:30 PM'];

const OCCASIONS = ['None', 'Anniversary', 'Birthday', 'Executive Dinner', 'Date Night', 'Proposal', "Chef's Tasting Table"];

function normalizeInitialView(input?: SeatingPreference): DiningViewName {
  if (!input) return 'The Main Open Hearth';
  const exact = DINING_VIEWS.find((v) => v.name === input);
  if (exact) return exact.name;
  // Map legacy seating names safely
  if (input === 'Open Hearth Counter') return 'The Main Open Hearth';
  if (input === 'Terrace') return 'The Starlight Terrace';
  if (input === 'Private Emerald Lounge') return 'The Private Wine Vault';
  return 'The Salon Alcoves';
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function ReservationsPage({
  initialSeating = 'The Main Open Hearth',
  onBookingCreated,
}: ReservationsPageProps) {
  const [date, setDate] = useState<string>(getTodayIso());
  const [servicePeriod, setServicePeriod] = useState<'dinner' | 'lunch'>('dinner');
  const [time, setTime] = useState<string>('7:30 PM');
  const [partySize, setPartySize] = useState<number>(2);
  const [seating, setSeating] = useState<DiningViewName>(() =>
    normalizeInitialView(initialSeating)
  );
  const [guestName, setGuestName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [occasion, setOccasion] = useState('None');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<Reservation | null>(null);

  const slots = servicePeriod === 'dinner' ? DINNER_SLOTS : LUNCH_SLOTS;
  const selectedView =
    DINING_VIEWS.find((v) => v.name === seating) ?? DINING_VIEWS[0];

  // Deterministic live availability message based on selection
  const availability = useMemo(() => {
    const dayOfWeek = date ? new Date(`${date}T12:00:00`).getDay() : 2;
    if (dayOfWeek === 1) {
      return { available: false, label: 'Closed on Mondays for hearth curing. Please choose Tuesday–Sunday.' };
    }
    const isPeak = time === '7:30 PM' || time === '8:00 PM' || time === '8:30 PM';
    if (isPeak && partySize >= 6) {
      return { available: true, label: 'Limited seating remaining · Instant confirmation available for private vaults & library tables.' };
    }
    if (isPeak) {
      return { available: true, label: `2 tables remaining in ${seating} for this prime seating window.` };
    }
    return { available: true, label: `Available in ${seating} · Instant confirmation.` };
  }, [date, time, partySize, seating]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!availability.available) {
      setError('Our dining room is closed on Mondays. Please select another date.');
      return;
    }
    if (guestName.trim().length < 2) {
      setError('Please enter the primary guest’s full name.');
      return;
    }
    if (!email.includes('@') || !email.includes('.')) {
      setError('Please provide a valid email address for your digital pass.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a reachable phone number.');
      return;
    }

    const newBooking: Reservation = {
      id: `live-${Date.now()}`,
      reference: generateBookingReference(),
      guestName: guestName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      date,
      time,
      partySize,
      seating,
      occasion: notes.trim() ? `${occasion !== 'None' ? occasion + ' · ' : ''}${notes.trim()}` : occasion,
      status: 'Confirmed',
      createdAt: new Date().toISOString(),
      isLiveBooking: true,
      estimatedSpend: selectedView.estimatedPerGuest * partySize,
    };

    const all = saveReservation(newBooking);
    onBookingCreated(all);
    setConfirmation(newBooking);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setConfirmation(null);
    setGuestName('');
    setEmail('');
    setPhone('');
    setNotes('');
    setOccasion('None');
    setError('');
  };

  return (
    <div className="page-enter pt-20">
      <section className="max-w-[1220px] mx-auto px-6 sm:px-10 lg:px-14 py-16 lg:py-24">
        <div className="max-w-2xl space-y-4 mb-16">
          <p className="font-label text-[10px] text-[#D6B270]">
            Carpe Noctem · Reservations
          </p>
          <h1 className="font-script text-[clamp(3.3rem,5.8vw,5.2rem)] leading-[1.35] text-[#F3E2BE]">
            Reserve Your Evening
          </h1>
          <div className="gold-rule-tapered max-w-xs" />
          <p className="font-body text-[18px] text-[#BFB5A4] leading-[1.78]">
            No deposit or payment required online. Select any of our six signature dining spaces at Savoré and receive an instant digital confirmation pass.
          </p>
        </div>

        {confirmation ? (
          <div className="relative max-w-2xl mx-auto glass-surface rounded-[1px] p-9 sm:p-14 space-y-8 shadow-2xl modal-enter">
            <div className="editorial-bracket top-3 left-3 border-t border-l" aria-hidden="true" />
            <div className="editorial-bracket top-3 right-3 border-t border-r" aria-hidden="true" />
            <div className="editorial-bracket bottom-3 left-3 border-b border-l" aria-hidden="true" />
            <div className="editorial-bracket bottom-3 right-3 border-b border-r" aria-hidden="true" />

            <div className="text-center space-y-4 pb-2">
              <div className="flex justify-center">
                <MaisonMonogram size="md" />
              </div>
              <div className="inline-flex items-center gap-2 text-[#D6B270]">
                <CheckCircle2 className="w-4 h-4 stroke-[1.4]" />
                <p className="font-label text-[10px]">Savoré · Digital Pass</p>
              </div>
              <h2 className="font-script text-4xl sm:text-5xl text-[#F3E2BE] leading-[1.3]">
                We await your arrival, {confirmation.guestName.split(' ')[0]}
              </h2>
              <p className="font-label text-[11px] text-[#D6B270] pt-1 tabular-nums">
                REF · {confirmation.reference}
              </p>
            </div>

            <div className="gold-rule-tapered" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-7 font-body text-[17px]">
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Date &amp; Time</p>
                <p className="text-[#F7F2E8] tabular-nums">
                  {confirmation.date} · {confirmation.time}
                </p>
              </div>
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Party Size</p>
                <p className="text-[#F7F2E8] tabular-nums">
                  {confirmation.partySize} {confirmation.partySize === 1 ? 'Guest' : 'Guests'}
                </p>
              </div>
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Reserved Dining View</p>
                <p className="text-[#F7F2E8]">{confirmation.seating}</p>
              </div>
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Status</p>
                <p className="font-label text-[10px] text-[#D6B270]">{confirmation.status}</p>
              </div>
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Guest Contact</p>
                <p className="text-[#F7F2E8]/92">{confirmation.email}</p>
                <p className="text-[#BFB5A4] tabular-nums">{confirmation.phone}</p>
              </div>
              <div>
                <p className="font-label text-[9px] text-[#BFB5A4] mb-1.5">Occasion &amp; Notes</p>
                <p className="text-[#F7F2E8]/92">{confirmation.occasion}</p>
              </div>
            </div>

            <div className="gold-rule-tapered" />

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-1">
              <p className="font-body text-[15px] italic text-[#BFB5A4]">
                24 Rue de la Lumière, Jackson Square · Saved to live operations log.
              </p>
              <button
                type="button"
                onClick={resetForm}
                className="btn-editorial-outline px-6 py-3 text-[10px] cursor-pointer whitespace-nowrap"
              >
                Make Another Booking
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
            {/* Left Selection Controls */}
            <div className="lg:col-span-7 space-y-11">
              {/* Date & Party Size */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <label htmlFor="res-date" className="font-label flex items-center gap-2 text-[10px] text-[#D6B270]">
                    <Calendar className="w-3.5 h-3.5 stroke-[1.3]" />
                    <span>Date</span>
                  </label>
                  <input
                    id="res-date"
                    type="date"
                    min={getTodayIso()}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-4 py-3 bg-[#16120F]/75 border border-[#D6B270]/22 rounded-[1px] font-body text-[17px] text-[#F7F2E8] tabular-nums focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  />
                </div>

                <div className="space-y-2.5">
                  <label htmlFor="res-party" className="font-label flex items-center gap-2 text-[10px] text-[#D6B270]">
                    <Users className="w-3.5 h-3.5 stroke-[1.3]" />
                    <span>Party Size</span>
                  </label>
                  <select
                    id="res-party"
                    value={partySize}
                    onChange={(e) => setPartySize(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-[#16120F]/75 border border-[#D6B270]/22 rounded-[1px] font-body text-[17px] text-[#F7F2E8] tabular-nums focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  >
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                      <option key={n} value={n} className="bg-[#0B0908]">
                        {n === 10 ? '10+ Guests (Private Dining)' : `${n} ${n === 1 ? 'Guest' : 'Guests'}`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Service Period & Time Slots */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <span className="font-label flex items-center gap-2 text-[10px] text-[#D6B270]">
                    <Clock className="w-3.5 h-3.5 stroke-[1.3]" />
                    <span>Select Time</span>
                  </span>
                  <div className="inline-flex p-1 bg-[#16120F]/75 border border-[#D6B270]/20 rounded-[1px]">
                    <button
                      type="button"
                      onClick={() => {
                        setServicePeriod('lunch');
                        setTime(LUNCH_SLOTS[2]);
                      }}
                      className={`font-label px-4 py-1.5 text-[9px] rounded-[1px] transition-colors cursor-pointer ${
                        servicePeriod === 'lunch'
                          ? 'bg-[#9A6B2F]/45 text-[#F3E2BE] border border-[#D6B270]/45'
                          : 'text-[#BFB5A4] hover:text-[#F7F2E8] border border-transparent'
                      }`}
                    >
                      Lunch
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setServicePeriod('dinner');
                        setTime(DINNER_SLOTS[4]);
                      }}
                      className={`font-label px-4 py-1.5 text-[9px] rounded-[1px] transition-colors cursor-pointer ${
                        servicePeriod === 'dinner'
                          ? 'bg-[#9A6B2F]/45 text-[#F3E2BE] border border-[#D6B270]/45'
                          : 'text-[#BFB5A4] hover:text-[#F7F2E8] border border-transparent'
                      }`}
                    >
                      Dinner
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {slots.map((slot) => {
                    const active = time === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setTime(slot)}
                        className={`font-body py-2.5 px-2 text-[16px] tabular-nums border rounded-[1px] transition-colors duration-300 cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[#D6B270] text-[#0B0908] border-[#D6B270] font-medium'
                            : 'bg-[#16120F]/70 text-[#F7F2E8]/90 border-[#D6B270]/20 hover:border-[#F3E2BE]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>

                <p
                  className={`font-body italic text-[16px] pt-1 ${
                    availability.available ? 'text-[#F3E2BE]' : 'text-rose-300'
                  }`}
                >
                  {availability.label}
                </p>
              </div>

              {/* 6 Dining Views Selection Dropdown + Interactive Cards */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <label htmlFor="res-view" className="font-label text-[10px] text-[#D6B270]">
                    Dining Space &amp; View
                  </label>
                  <select
                    id="res-view"
                    value={seating}
                    onChange={(e) => setSeating(e.target.value as DiningViewName)}
                    className="sm:min-w-[270px] px-4 py-2 bg-[#16120F]/80 border border-[#D6B270]/35 rounded-[1px] font-body text-[16px] text-[#F3E2BE] focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  >
                    {DINING_VIEWS.map((view) => (
                      <option key={view.id} value={view.name} className="bg-[#0B0908]">
                        {view.name} ({view.capacity})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {DINING_VIEWS.map((view) => {
                    const active = seating === view.name;
                    return (
                      <button
                        key={view.id}
                        type="button"
                        onClick={() => setSeating(view.name)}
                        className={`text-left p-5 border rounded-[1px] transition-colors duration-300 cursor-pointer backdrop-blur-md ${
                          active
                            ? 'bg-[#231B16]/75 border-[#D6B270]'
                            : 'bg-[#16120F]/65 border-[#D6B270]/20 hover:border-[#D6B270]/50'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2 mb-1">
                          <span className="font-script text-[25px] leading-[1.25] text-[#F3E2BE]">
                            {view.name}
                          </span>
                        </div>
                        <p className="font-label text-[8px] text-[#D6B270] mb-1.5">
                          {view.capacity} · {view.bestTime}
                        </p>
                        <p className="font-body text-[15px] text-[#BFB5A4] leading-[1.58]">
                          {view.tagline}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Guest Details Column */}
            <div className="lg:col-span-5">
              <div className="glass-surface rounded-[1px] p-7 sm:p-9 space-y-5">
                <h2 className="font-script text-[40px] leading-[1.3] text-[#F3E2BE] pb-4 border-b border-[#D6B270]/16">
                  Guest Details
                </h2>

                <div className="p-4 bg-[#0B0908]/65 border border-[#D6B270]/22 space-y-1">
                  <p className="font-label text-[8.5px] text-[#D6B270]">Selected View</p>
                  <p className="font-script text-[26px] leading-[1.25] text-[#F3E2BE]">
                    {selectedView.name}
                  </p>
                  <p className="font-body italic text-[14.5px] text-[#BFB5A4]">
                    {selectedView.capacity} · {selectedView.atmosphere}
                  </p>
                </div>

                <div className="space-y-2">
                  <label htmlFor="res-name" className="font-label text-[9px] text-[#BFB5A4]">
                    Full Name *
                  </label>
                  <input
                    id="res-name"
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="e.g. Camille Laurent"
                    className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[17px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="res-email" className="font-label text-[9px] text-[#BFB5A4]">
                    Email Address *
                  </label>
                  <input
                    id="res-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@domain.com"
                    className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[17px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="res-phone" className="font-label text-[9px] text-[#BFB5A4]">
                    Phone Number *
                  </label>
                  <input
                    id="res-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (415) 555-0100"
                    className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[17px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 tabular-nums focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="res-occasion" className="font-label text-[9px] text-[#BFB5A4]">
                    Special Occasion
                  </label>
                  <select
                    id="res-occasion"
                    value={occasion}
                    onChange={(e) => setOccasion(e.target.value)}
                    className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[17px] text-[#F7F2E8] focus:outline-none focus:border-[#F3E2BE] transition-colors"
                  >
                    {OCCASIONS.map((occ) => (
                      <option key={occ} value={occ} className="bg-[#0B0908]">
                        {occ}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label htmlFor="res-notes" className="font-label text-[9px] text-[#BFB5A4]">
                    Dietary Requests or Notes
                  </label>
                  <textarea
                    id="res-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Allergies, tasting preferences, or celebratory details…"
                    className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[17px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors resize-none"
                  />
                </div>

                {error && (
                  <p className="font-body text-[16px] text-rose-300 pt-1">{error}</p>
                )}

                <button
                  type="submit"
                  className="w-full gold-glow-btn py-4 px-6 text-[10px] cursor-pointer mt-2"
                >
                  Confirm Reservation
                </button>

                <p className="font-body italic text-[15px] text-[#BFB5A4] text-center">
                  No card required · Free modification up to 6 hours prior
                </p>
              </div>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
