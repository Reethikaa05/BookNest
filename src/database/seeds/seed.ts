import * as bcrypt from 'bcrypt';
import { AppDataSource } from '../data-source';
import { User } from '../../auth/entities/user.entity';
import { Service } from '../../services/entities/service.entity';
import { Booking } from '../../bookings/entities/booking.entity';
import { BookingStatus } from '../../bookings/enums/booking-status.enum';

async function seed() {
  await AppDataSource.initialize();
  console.log('📦 Data source initialized. Seeding...');

  const userRepo = AppDataSource.getRepository(User);
  const serviceRepo = AppDataSource.getRepository(Service);
  const bookingRepo = AppDataSource.getRepository(Booking);

  // Clear old bookings and services to allow clean re-run of seeding
  console.log('🧹 Clearing old bookings and services...');
  await bookingRepo.clear();
  await serviceRepo.clear();

  const existingAdmin = await userRepo.findOne({
    where: { email: 'admin@en2h.com' },
  });
  let admin = existingAdmin;
  if (!existingAdmin) {
    admin = userRepo.create({
      name: 'EN2H Admin',
      email: 'admin@en2h.com',
      password: await bcrypt.hash('Admin@123', 10),
    });
    await userRepo.save(admin);
    console.log('✅ Created demo admin user -> admin@en2h.com / Admin@123');
  }

  // Re-seed services
  const services = await serviceRepo.save([
    serviceRepo.create({
      title: 'Haircut & Styling',
      description: 'A relaxing haircut and styling session with our senior stylist.',
      duration: 45,
      price: 29.99,
      isActive: true,
    }),
    serviceRepo.create({
      title: 'Deep Tissue Massage',
      description: '60 minutes of therapeutic deep tissue massage to relieve tension.',
      duration: 60,
      price: 79.0,
      isActive: true,
    }),
    serviceRepo.create({
      title: 'Manicure & Pedicure',
      description: 'Full manicure and pedicure treatment with gel polish finish.',
      duration: 50,
      price: 45.5,
      isActive: true,
    }),
    serviceRepo.create({
      title: 'Consultation Call',
      description: 'A 15-minute discovery call to discuss your needs.',
      duration: 15,
      price: 0,
      isActive: true,
    }),
  ]);
  console.log(`✅ Seeded ${services.length} services`);

  // Generate fake bookings for the last 14 days and next 7 days
  const names = [
    'Alice Johnson', 'Bob Williams', 'Charlie Brown', 'Diana Prince', 'Evan Wright',
    'Fiona Gallagher', 'George Clooney', 'Hannah Abbott', 'Ian Malcolm', 'Julia Roberts',
    'Kevin Bacon', 'Laura Croft', 'Michael Scott', 'Natalie Portman', 'Oliver Twist',
    'Penelope Cruz', 'Quentin Tarantino', 'Rachel Green', 'Steve Rogers', 'Tony Stark',
    'Uma Thurman', 'Victor Frankenstein', 'Wendy Darling', 'Xavier Hernandez', 'Yolanda Hadid',
    'Zachary Levi'
  ];

  const timeSlots = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  const activeServices = services.filter(s => s.isActive);
  const bookingsToSave: Booking[] = [];
  const usedSlots = new Set<string>();

  console.log('📊 Generating bookings over a 21-day range...');
  
  // Loop from 14 days ago to 6 days in the future
  for (let i = -14; i <= 6; i++) {
    const targetDate = new Date();
    targetDate.setDate(targetDate.getDate() + i);
    const dateStr = targetDate.toISOString().slice(0, 10);

    // Random number of bookings per day (between 1 and 3)
    const dailyCount = Math.floor(Math.random() * 3) + 1;

    for (let b = 0; b < dailyCount; b++) {
      const service = activeServices[Math.floor(Math.random() * activeServices.length)];
      const name = names[Math.floor(Math.random() * names.length)];
      const email = name.toLowerCase().replace(/[^a-z0-9]/g, '') + '@example.com';
      const phone = '+1555' + Math.floor(1000000 + Math.random() * 9000000);

      // Find an unused time slot for this service and date
      let timeSlot = '';
      for (const slot of timeSlots) {
        const key = `${service.id}|${dateStr}|${slot}`;
        if (!usedSlots.has(key)) {
          timeSlot = slot;
          usedSlots.add(key);
          break;
        }
      }

      if (!timeSlot) continue; // No free slots left for this service today, skip

      // Determine status based on relative date
      let status: BookingStatus;
      if (i < 0) {
        // Past bookings
        const rand = Math.random();
        if (rand < 0.75) {
          status = BookingStatus.COMPLETED;
        } else if (rand < 0.90) {
          status = BookingStatus.CONFIRMED;
        } else {
          status = BookingStatus.CANCELLED;
        }
      } else {
        // Future bookings
        const rand = Math.random();
        if (rand < 0.40) {
          status = BookingStatus.PENDING;
        } else if (rand < 0.85) {
          status = BookingStatus.CONFIRMED;
        } else {
          status = BookingStatus.CANCELLED;
        }
      }

      bookingsToSave.push(
        bookingRepo.create({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          serviceId: service.id,
          bookingDate: dateStr,
          bookingTime: timeSlot,
          status: status,
          notes: Math.random() > 0.6 ? 'Seeded demo booking.' : undefined,
        })
      );
    }
  }

  await bookingRepo.save(bookingsToSave);
  console.log(`✅ Seeded ${bookingsToSave.length} total bookings successfully.`);

  await AppDataSource.destroy();
  console.log('🌱 Seeding complete.');
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
