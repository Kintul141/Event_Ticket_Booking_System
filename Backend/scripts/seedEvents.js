// Idempotent CLI script to seed 10 edge-case events covering seat, pricing, category, and date boundaries.
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

const { Event } = require('../models/Event');
const User = require('../models/User');
const { connectDB, disconnectDB } = require('../config/db');

const offsetDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
const offsetHours = (hours) => new Date(Date.now() + hours * 60 * 60 * 1000);

const buildDummyEvents = () => [
  {
    eventCode: 'EVT-CON-101',
    name: 'Indie Rock Acoustic Night',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    dateTime: offsetDays(14),
    ticketPrice: 1499,
    seatsAvailable: 250,
  },
  {
    eventCode: 'EVT-CON-102',
    name: 'Midnight Electronic Live',
    venue: 'NSCI Dome, Worli',
    category: 'concert',
    dateTime: offsetDays(5),
    ticketPrice: 2499,
    seatsAvailable: 8,
  },
  {
    eventCode: 'EVT-TH-103',
    name: 'Hamlet Modern Adaptation',
    venue: 'Prithvi Theatre, Juhu',
    category: 'theatre',
    dateTime: offsetDays(3),
    ticketPrice: 799,
    seatsAvailable: 1,
  },
  {
    eventCode: 'EVT-SP-104',
    name: 'Mumbai Super Derby',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    dateTime: offsetDays(10),
    ticketPrice: 1299,
    seatsAvailable: 0,
  },
  {
    eventCode: 'EVT-CF-105',
    name: 'Open Source Community Meetup',
    venue: 'T-Hub Auditorium, Hyderabad',
    category: 'conference',
    dateTime: offsetDays(20),
    ticketPrice: 0,
    seatsAvailable: 120,
  },
  {
    eventCode: 'EVT-TH-106',
    name: 'Classical Sitar & Jazz Fusion',
    venue: 'NCPA Jamshed Bhabha Theatre',
    category: 'theatre',
    dateTime: offsetDays(12),
    ticketPrice: 499.99,
    seatsAvailable: 40,
  },
  {
    eventCode: 'EVT-CF-107',
    name: 'AI Architecture Summit VIP',
    venue: 'Bangalore International Exhibition Centre',
    category: 'conference',
    dateTime: offsetDays(30),
    ticketPrice: 9999,
    seatsAvailable: 15,
  },
  {
    eventCode: 'EVT-SP-108',
    name: 'Pro Badminton Evening Clash',
    venue: 'Indira Gandhi Arena, Delhi',
    category: 'sports',
    dateTime: offsetHours(2),
    ticketPrice: 599,
    seatsAvailable: 35,
  },
  {
    eventCode: 'EVT-PAST-109',
    name: 'Retro Synthwave Showcase',
    venue: 'Blue Frog Stage, Pune',
    category: 'concert',
    dateTime: offsetDays(-3),
    ticketPrice: 899,
    seatsAvailable: 25,
  },
  {
    eventCode: 'EVT-PAST-110',
    name: 'City Championship Finals',
    venue: 'Kanteerava Stadium, Bengaluru',
    category: 'sports',
    dateTime: offsetDays(-10),
    ticketPrice: 1500,
    seatsAvailable: 0,
  },
];

const seedEvents = async () => {
  await connectDB();

  const adminUser = await User.findOne({ role: 'admin' }).select('_id');
  const dummyEvents = buildDummyEvents();

  for (const item of dummyEvents) {
    await Event.findOneAndUpdate(
      { eventCode: item.eventCode },
      {
        $set: {
          ...item,
          ...(adminUser ? { createdBy: adminUser._id } : {}),
        },
      },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
  }

  console.log(`Seeded ${dummyEvents.length} dummy events successfully.`);
};

if (require.main === module) {
  seedEvents()
    .then(async () => {
      await disconnectDB();
      process.exit(0);
    })
    .catch(async (error) => {
      console.error('Event seed failed:', error.message);
      await disconnectDB().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seedEvents, buildDummyEvents };
