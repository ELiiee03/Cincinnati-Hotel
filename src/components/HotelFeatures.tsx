import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

const rooms = [
  { name: "Deluxe King Room", price: "$289", features: ["City view", "King bed", "55\" Smart TV", "Rainfall shower"] },
  { name: "Junior Suite", price: "$489", features: ["Panoramic view", "Separate lounge", "Soaking tub", "Butler service"] },
  { name: "Presidential Suite", price: "$1,200", features: ["2 bedrooms", "Private terrace", "Grand piano", "Personal chef on request"] },
];

const restaurant = {
  name: "Allure Restaurant",
  chef: "Executive Chef Marcus Ellaine",
  hours: { breakfast: "7:00 AM – 10:30 AM", lunch: "12:00 PM – 3:00 PM", dinner: "6:00 PM – 11:00 PM" },
  wineLabels: 800,
  badge: "Fine Dining",
};

const wellness = {
  name: "Aqua Terrace & Spa",
  poolHours: "6:00 AM – 10:00 PM",
  treatmentRooms: 12,
  amenities: ["Infinity Pool", "Heated Jacuzzi", "Couples Spa", "Cold Plunge", "Yoga Deck", "Cabana Hire"],
};

export function HotelFeatures() {
  return (
    <section className="w-full py-24 space-y-32">
      {/* Section Header */}
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        className="text-center space-y-6 max-w-3xl mx-auto px-6"
      >
        <div className="flex items-center justify-center space-x-4">
          <div className="h-[1px] w-16 bg-primary/50" />
          <span className="text-primary text-xl">✦</span>
          <div className="h-[1px] w-16 bg-primary/50" />
        </div>
        
        <div className="space-y-4">
          <h2 className="font-headline text-primary text-4xl md:text-[2.5rem] tracking-[0.15em] uppercase">
            Discover Cincinnati Hotel
          </h2>
          <p className="font-decorative italic text-secondary/95 text-lg md:text-[1.1rem]">
            Where Every Detail Tells a Story
          </p>
        </div>

        <div className="flex items-center justify-center space-x-4">
          <div className="h-[1px] w-16 bg-primary/50" />
          <span className="text-primary text-xl">✦</span>
          <div className="h-[1px] w-16 bg-primary/50" />
        </div>
      </motion.div>

      {/* Feature 1 — Rooms & Suites (copy left, Aqua-style image right) */}
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        className="w-full"
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch gap-8 md:gap-12 px-4 md:px-8">
          <div className="w-full md:w-[45%] p-2 md:py-8 md:pr-4 lg:pr-8 flex flex-col justify-center space-y-10 order-2 md:order-1">
            <div className="space-y-4">
              <h3 className="font-headline text-2xl md:text-4xl text-primary uppercase tracking-wider">
                Rooms & Suites
              </h3>
              <div className="h-[1px] w-12 bg-primary/50" />
            </div>

            <div className="space-y-4">
              {rooms.map((room, idx) => (
                <div key={idx} className="flex justify-between items-baseline border-b border-border/50 pb-2">
                  <span className="font-body text-foreground/90">{room.name}</span>
                  <span className="font-body tabular-nums text-primary text-sm md:text-base">from {room.price}/night</span>
                </div>
              ))}
            </div>

            <p className="font-decorative text-secondary text-[1.05rem] leading-relaxed">
              Floor-to-ceiling windows with city views,
              Egyptian cotton linens, rainfall showers,
              and a curated minibar stocked with local
              artisanal selections.
            </p>

            <ul className="space-y-2">
              {['King & Twin options', 'Free high-speed Wi-Fi', '24-hr room service'].map((item, idx) => (
                <li key={idx} className="flex items-center text-sm text-foreground/90 font-body">
                  <span className="text-primary mr-3 text-xs">✦</span>
                  {item}
                </li>
              ))}
            </ul>

            <motion.button 
              whileHover="hover"
              className="group flex items-center space-x-2 text-primary border border-primary/50 px-6 py-3 w-fit hover:bg-primary/5 transition-colors"
            >
              <span className="font-body uppercase tracking-widest text-sm">Explore Rooms</span>
              <motion.div variants={{ hover: { x: 4 } }}>
                <ArrowRight className="w-4 h-4" />
              </motion.div>
            </motion.button>
          </div>

          <div className="w-full md:w-[55%] order-1 md:order-2">
            <div className="relative w-full h-[280px] sm:h-[360px] md:h-[min(520px,55vh)] md:min-h-[480px] rounded-2xl overflow-hidden border border-border/30 bg-[#0F0F0F]">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-900/30 to-neutral-900/70 z-10 mix-blend-multiply pointer-events-none" />
              <img 
                src="https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80" 
                alt="Rooms & Suites" 
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 z-20 flex items-center justify-center opacity-10 pointer-events-none">
                <span className="font-headline text-7xl md:text-9xl text-white uppercase tracking-widest">Room</span>
              </div>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Feature 2 — The Restaurant (Aqua-style image left, copy right) */}
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        className="w-full"
      >
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch gap-8 md:gap-12 px-4 md:px-8">
          <div className="w-full md:w-[55%] order-1">
            <div className="relative w-full h-[280px] sm:h-[360px] md:h-[min(520px,55vh)] md:min-h-[480px] rounded-2xl overflow-hidden border border-border/30 bg-[#0F0F0F]">
              <img 
                src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80" 
                alt="Allure Restaurant" 
                className="absolute inset-0 w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="w-full md:w-[45%] p-2 md:py-8 md:pl-4 lg:pl-8 flex flex-col justify-center space-y-10 order-2">
            <div className="space-y-4">
              <span className="inline-block px-3 py-1 bg-primary text-primary-foreground rounded-full text-[10px] font-body uppercase tracking-widest w-fit">
                {restaurant.badge}
              </span>
              <h3 className="font-headline text-2xl md:text-4xl text-primary uppercase tracking-wider">
                {restaurant.name}
              </h3>
              <div className="h-[1px] w-12 bg-primary/50" />
            </div>

            <div className="space-y-3 font-body text-sm">
              <div className="flex justify-between items-center text-foreground/93">
                <span className="uppercase tracking-wider">Breakfast</span>
                <span className="font-body tabular-nums text-primary/80">{restaurant.hours.breakfast}</span>
              </div>
              <div className="flex justify-between items-center text-foreground/93">
                <span className="uppercase tracking-wider">Lunch</span>
                <span className="font-body tabular-nums text-primary/80">{restaurant.hours.lunch}</span>
              </div>
              <div className="flex justify-between items-center text-foreground/93">
                <span className="uppercase tracking-wider">Dinner</span>
                <span className="font-body tabular-nums text-primary/80">{restaurant.hours.dinner}</span>
              </div>
            </div>

            <div className="space-y-6">
              <p className="font-decorative text-secondary text-[1.05rem] leading-relaxed">
                A culinary journey through contemporary
                American cuisine, helmed by <span className="italic">{restaurant.chef}</span>. 
                Featuring seasonal tasting menus and an award-winning wine cellar of over <span className="font-headline text-primary text-2xl mx-1">{restaurant.wineLabels}+</span> labels.
              </p>
            </div>

            <motion.button 
              whileHover="hover"
              className="group flex items-center space-x-2 text-primary border border-primary/50 px-6 py-3 w-fit hover:bg-primary/5 transition-colors"
            >
              <span className="font-body uppercase tracking-widest text-sm">Reserve a Table</span>
              <motion.div variants={{ hover: { x: 4 } }}>
                <ArrowRight className="w-4 h-4" />
              </motion.div>
            </motion.button>
          </div>
        </div>
      </motion.div>

      {/* Feature 3 — The Pool & Wellness */}
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        className="w-full max-w-7xl mx-auto px-4 md:px-8"
      >
        <div className="relative w-full rounded-2xl overflow-hidden bg-[#0F0F0F] border border-border/30">
          <div className="relative h-[400px] md:h-[500px] w-full overflow-hidden">
            <motion.img 
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.6 }}
              src="https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=2000&q=80" 
              alt="Aqua Terrace & Spa" 
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0F0F0F] via-[#0F0F0F]/80 to-transparent" />
          </div>

          <div className="relative -mt-32 md:-mt-40 z-10 flex flex-col items-center text-center p-8 md:p-12 space-y-8">
            <h3 className="font-headline text-2xl md:text-[2rem] text-white uppercase tracking-wider">
              {wellness.name}
            </h3>

            <div className="flex flex-col md:flex-row items-center justify-center space-y-2 md:space-y-0 md:space-x-4 font-body text-secondary text-sm md:text-base">
              <span>Rooftop infinity pool</span>
              <span className="hidden md:inline text-primary">|</span>
              <span>Open {wellness.poolHours}</span>
            </div>

            <p className="font-decorative text-secondary text-lg leading-relaxed">
              Full-service spa with {wellness.treatmentRooms} treatment rooms<br/>
              Sauna · Steam Room · Cold Plunge · Yoga Deck
            </p>

            <motion.div 
              variants={{
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: { staggerChildren: 0.06 }
                }
              }}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true }}
              className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl"
            >
              {wellness.amenities.map((amenity, idx) => (
                <motion.div 
                  key={idx}
                  variants={{
                    hidden: { opacity: 0, y: 10 },
                    show: { opacity: 1, y: 0 }
                  }}
                  className="px-4 py-2 rounded-full border border-primary/30 bg-black/40 text-secondary/90 text-xs font-body uppercase tracking-wider text-center"
                >
                  {amenity}
                </motion.div>
              ))}
            </motion.div>

            <div className="pt-6 border-t border-border/30 w-full max-w-xl text-center space-y-1">
              <p className="font-body text-xs text-secondary/90">Cabana reservations available for hotel guests.</p>
              <p className="font-body text-xs text-secondary/90">Spa appointments recommended 48 hours in advance.</p>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
