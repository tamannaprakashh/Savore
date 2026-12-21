import { FormEvent, useEffect, useState } from 'react';
import { Car, CheckCircle2, Clock, Mail, MapPin, Phone, Shirt } from 'lucide-react';
import { getRestaurantOpenStatus } from '../utils/storage';

export function ContactPage() {
  const [openStatus, setOpenStatus] = useState(() => getRestaurantOpenStatus());
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Private Dining & Events');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      setOpenStatus(getRestaurantOpenStatus());
    }, 60000);
    return () => window.clearInterval(id);
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes('@') || !message.trim()) return;
    setSubmitted(true);
  };

  return (
    <div className="page-enter pt-20">
      <section className="max-w-[1440px] mx-auto px-6 sm:px-10 lg:px-14 py-16 lg:py-24">
        {/* Heading + Live Open/Closed Status */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 pb-12 border-b border-[#D6B270]/16">
          <div className="space-y-4 max-w-2xl">
            <p className="font-script text-[32px] leading-[1.45] text-[#D6B270]">
              Carpe Noctem · The Dining House
            </p>
            <h1 className="font-heading text-[clamp(2.6rem,5vw,4.2rem)] leading-[1.08] text-[#F7F2E8]">
              Contact &amp; <em className="italic text-[#F3E2BE]">Hours</em>
            </h1>
            <p className="font-body text-[14.5px] text-[#BFB5A4] leading-[1.82]">
              Nestled inside a restored 1908 brick atelier in Jackson Square. Reach our private maître d’ at Savoré for dining reservations, cellar inquiries, or press requests.
            </p>
          </div>

          <div className="glass-surface rounded-[1px] p-6 min-w-[290px] space-y-1.5">
            <div className="flex items-center gap-2.5">
              <span className={`font-label text-[10px] ${openStatus.isOpen ? 'text-[#F3E2BE]' : 'text-[#D6B270]'}`}>
                {openStatus.label}
              </span>
            </div>
            <p className="font-heading text-[15px] italic text-[#BFB5A4]">{openStatus.detail}</p>
          </div>
        </div>

        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-14 lg:gap-16">
          {/* Location & Details */}
          <div className="lg:col-span-5 space-y-10">
            <div className="space-y-7">
              <div className="flex items-start gap-4">
                <MapPin className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <h2 className="font-label text-[10px] text-[#D6B270] mb-1.5">
                    Address
                  </h2>
                  <p className="font-body text-[14px] text-[#BFB5A4] leading-[1.78]">
                    24 Rue de la Lumière<br />
                    Jackson Square, San Francisco, CA 94111
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Clock className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div className="space-y-2">
                  <h2 className="font-label text-[10px] text-[#D6B270]">
                    Opening Hours
                  </h2>
                  <div className="font-body text-[14px] text-[#BFB5A4] space-y-1.5 tabular-nums">
                    <p><span className="text-[#F7F2E8]">Tue – Sun Lunch:</span> 12:00 PM – 2:30 PM</p>
                    <p><span className="text-[#F7F2E8]">Tue – Sun Dinner:</span> 5:30 PM – 11:00 PM</p>
                    <p><span className="text-[#F7F2E8]">Monday:</span> Closed</p>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Phone className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <h2 className="font-label text-[10px] text-[#D6B270] mb-1.5">
                    Direct Line
                  </h2>
                  <a
                    href="tel:+14155550192"
                    className="font-body text-[14px] text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors tabular-nums"
                  >
                    +1 (415) 555-0192
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Mail className="w-4 h-4 text-[#D6B270] shrink-0 mt-1 stroke-[1.3]" />
                <div>
                  <h2 className="font-label text-[10px] text-[#D6B270] mb-1.5">
                    Concierge Email
                  </h2>
                  <a
                    href="mailto:concierge@savore.dining"
                    className="font-body text-[14px] text-[#BFB5A4] hover:text-[#F3E2BE] transition-colors"
                  >
                    concierge@savore.dining
                  </a>
                </div>
              </div>
            </div>

            <div className="gold-rule-tapered" />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="font-label flex items-center gap-2 text-[9px] text-[#D6B270]">
                  <Shirt className="w-3.5 h-3.5 stroke-[1.3]" />
                  <span>Dress Code</span>
                </div>
                <p className="font-body text-[13px] text-[#BFB5A4] leading-[1.72]">
                  Smart elegant attire is kindly observed across the main dining room and candlelit bar.
                </p>
              </div>
              <div className="space-y-2">
                <div className="font-label flex items-center gap-2 text-[9px] text-[#D6B270]">
                  <Car className="w-3.5 h-3.5 stroke-[1.3]" />
                  <span>Valet &amp; Arrival</span>
                </div>
                <p className="font-body text-[13px] text-[#BFB5A4] leading-[1.72]">
                  Evening valet service available nightly from 5:15 PM at our courtyard entrance.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Contact Form */}
          <div className="lg:col-span-7">
            <div className="glass-surface rounded-[1px] p-8 sm:p-11">
              {submitted ? (
                <div className="py-14 text-center space-y-5">
                  <CheckCircle2 className="w-10 h-10 text-[#D6B270] mx-auto stroke-[1.2]" />
                  <h2 className="font-heading text-3xl text-[#F7F2E8]">
                    Inquiry <em className="italic text-[#F3E2BE]">Received</em>
                  </h2>
                  <p className="font-body text-[14px] text-[#BFB5A4] max-w-md mx-auto leading-[1.8]">
                    Thank you, {name}. Our private maître d’ will respond to <span className="text-[#F7F2E8]">{email}</span> within one business day.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setName('');
                      setEmail('');
                      setMessage('');
                    }}
                    className="btn-editorial-outline mt-2 px-7 py-3 text-[10px] cursor-pointer"
                  >
                    Send Another Message
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="pb-4 border-b border-[#D6B270]/16">
                    <p className="font-label text-[9px] text-[#D6B270] mb-1.5">
                      Private Hospitality
                    </p>
                    <h2 className="font-heading text-3xl text-[#F7F2E8]">
                      Send a Note to Our <em className="italic text-[#F3E2BE]">Maître d’</em>
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <div className="space-y-2">
                      <label htmlFor="contact-name" className="font-label text-[9px] text-[#BFB5A4]">
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[13.5px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors"
                      />
                    </div>
                    <div className="space-y-2">
                      <label htmlFor="contact-email" className="font-label text-[9px] text-[#BFB5A4]">
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@domain.com"
                        className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[13.5px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-topic" className="font-label text-[9px] text-[#BFB5A4]">
                      Subject
                    </label>
                    <select
                      id="contact-topic"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[13.5px] text-[#F7F2E8] focus:outline-none focus:border-[#F3E2BE] transition-colors"
                    >
                      <option value="Private Dining & Events" className="bg-[#0B0908]">
                        Private Dining &amp; Events
                      </option>
                      <option value="Dietary & Allergen Question" className="bg-[#0B0908]">
                        Dietary &amp; Allergen Question
                      </option>
                      <option value="Wine Cellar & Pairing" className="bg-[#0B0908]">
                        Wine Cellar &amp; Pairing
                      </option>
                      <option value="Press & Partnerships" className="bg-[#0B0908]">
                        Press &amp; Partnerships
                      </option>
                      <option value="General Inquiry" className="bg-[#0B0908]">
                        General Inquiry
                      </option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="contact-msg" className="font-label text-[9px] text-[#BFB5A4]">
                      Message *
                    </label>
                    <textarea
                      id="contact-msg"
                      rows={5}
                      required
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="How may we assist you?"
                      className="w-full px-4 py-3 bg-[#0B0908]/78 border border-[#D6B270]/20 rounded-[1px] font-body text-[13.5px] text-[#F7F2E8] placeholder:text-[#BFB5A4]/45 focus:outline-none focus:border-[#F3E2BE] transition-colors resize-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="gold-glow-btn px-9 py-4 text-[10px] cursor-pointer"
                  >
                    Send Inquiry
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
