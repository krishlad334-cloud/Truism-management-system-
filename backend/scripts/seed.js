import path from 'node:path';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../src/config/db.js';
import '../src/config/env.js';
import {
  Destination,
  Package,
  User,
  Vehicle,
} from '../src/models/index.js';
import { getMigrationStatus } from './migrate.js';

function futureDateIST(daysAhead) {
  const ms = Date.now() + daysAhead * 24 * 60 * 60 * 1000;
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date(ms));
}

function resolveSeedConfig(overrides = {}) {
  const adminEmail = (overrides.adminEmail || process.env.SEED_ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = overrides.adminPassword || process.env.SEED_ADMIN_PASSWORD || '';
  const adminName = (overrides.adminName || process.env.SEED_ADMIN_NAME || 'TripNova Admin').trim();

  const customerEmail = (overrides.customerEmail || process.env.SEED_CUSTOMER_EMAIL || '').trim().toLowerCase();
  const customerPassword = overrides.customerPassword || process.env.SEED_CUSTOMER_PASSWORD || '';
  const customerName = (overrides.customerName || process.env.SEED_CUSTOMER_NAME || 'Demo Traveller').trim();
  const customerPhone = (overrides.customerPhone || process.env.SEED_CUSTOMER_PHONE || '9800000099').trim();

  if (!adminEmail || !adminPassword || !customerEmail || !customerPassword) {
    throw new Error(
      'Seed credentials missing. Set SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD, SEED_CUSTOMER_EMAIL, and SEED_CUSTOMER_PASSWORD in environment.'
    );
  }
  if (adminPassword.length < 8 || customerPassword.length < 8) {
    throw new Error('Seed passwords must be at least 8 characters long.');
  }

  return {
    admin: { name: adminName, email: adminEmail, password: adminPassword, role: 'admin' },
    customer: {
      name: customerName,
      email: customerEmail,
      password: customerPassword,
      phone: customerPhone,
      role: 'customer',
    },
  };
}

async function upsertUserPreservePassword(userData) {
  const existing = await User.findOne({ email: userData.email });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(userData.password, 12);
  return User.create({
    name: userData.name,
    email: userData.email,
    passwordHash,
    phone: userData.phone,
    role: userData.role,
    active: true,
  });
}

/**
 * Idempotently seed 2 users (admin + demo customer), 3 destinations, 3 vehicles,
 * and 6 active packages with 2 non-overlapping future departures each.
 * Never resets bookedSeats or overwrites existing user passwords.
 */
export async function seedDatabase(overrides = {}) {
  const status = await getMigrationStatus(mongoose.connection);
  const appliedVersions = new Set(status.applied.map((item) => item.version));
  if (!appliedVersions.has('001') || !appliedVersions.has('002')) {
    throw new Error('Migrations 001 and 002 must be applied before running seed.');
  }

  const { admin, customer } = resolveSeedConfig(overrides);

  await upsertUserPreservePassword(admin);
  await upsertUserPreservePassword(customer);

  const destinationSpecs = [
    {
      name: 'Manali Alpine Valley',
      slug: 'manali-alpine-valley',
      state: 'Himachal Pradesh',
      country: 'India',
      description:
        'Snow-kissed Himalayan ridges, cedar pine trails, Solang meadow vistas, and scenic Beas valley drives.',
      imageUrl: '/images/dest-alpine-valley.jpg',
      active: true,
    },
    {
      name: 'Goa Emerald Coast',
      slug: 'goa-emerald-coast',
      state: 'Goa',
      country: 'India',
      description:
        'Sunlit palm-fringed coves, calm turquoise bays, cliffside sunset forts, and relaxed coastal charm.',
      imageUrl: '/images/dest-coastal-bay.jpg',
      active: true,
    },
    {
      name: 'Udaipur Royal Lakes',
      slug: 'udaipur-royal-lakes',
      state: 'Rajasthan',
      country: 'India',
      description:
        'Golden sandstone lakeside palaces, tranquil Lake Pichola waters, Aravalli overlooks, and timeless royal heritage.',
      imageUrl: '/images/dest-heritage-lake.jpg',
      active: true,
    },
  ];

  const destinationMap = {};
  for (const spec of destinationSpecs) {
    const doc = await Destination.findOneAndUpdate(
      { slug: spec.slug },
      { $set: spec },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    destinationMap[spec.slug] = doc;
  }

  const vehicleSpecs = [
    {
      name: 'Himalayan Volvo Coach',
      type: 'bus',
      registrationNo: 'HP01TN1001',
      capacity: 36,
      driverName: 'Rajesh Thakur',
      driverPhone: '9800000001',
      imageUrl: '/images/hero-alpine.jpg',
      active: true,
    },
    {
      name: 'Coastal Comfort Tempo',
      type: 'tempo',
      registrationNo: 'GA03TN2002',
      capacity: 14,
      driverName: 'Suresh Naik',
      driverPhone: '9800000002',
      imageUrl: '/images/dest-coastal-bay.jpg',
      active: true,
    },
    {
      name: 'Royal Heritage Crysta',
      type: 'car',
      registrationNo: 'RJ27TN3003',
      capacity: 6,
      driverName: 'Mahendra Rathore',
      driverPhone: '9800000003',
      imageUrl: '/images/dest-heritage-lake.jpg',
      active: true,
    },
  ];

  const vehicleMap = {};
  for (const spec of vehicleSpecs) {
    const doc = await Vehicle.findOneAndUpdate(
      { registrationNo: spec.registrationNo },
      { $set: spec },
      { upsert: true, returnDocument: 'after', runValidators: true }
    );
    vehicleMap[spec.registrationNo] = doc;
  }

  const packageSpecs = [
    {
      title: 'Manali Solang & Rohtang Alpine Escape',
      slug: 'manali-solang-alpine-escape',
      destinationSlug: 'manali-alpine-valley',
      vehicleReg: 'HP01TN1001',
      description:
        'Experience cedar pine valleys, Solang alpine viewpoints, and Old Manali heritage walks aboard a scenic Volvo coach.',
      imageUrl: '/images/dest-alpine-valley.jpg',
      days: 4,
      nights: 3,
      pricePaise: 1499900,
      pickupPoints: ['Delhi Kashmere Gate ISBT', 'Chandigarh Sector 43'],
      facilities: ['Volvo AC Coach', 'Guided Sightseeing', 'Morning Tea Stops', 'Luggage Assistance'],
      itinerary: [
        { day: 1, stops: ['Mall Road', 'Van Vihar'], description: 'Arrive in Manali and enjoy an evening cedar forest walk.' },
        { day: 2, stops: ['Solang Valley', 'Anjani Mahadev'], description: 'Full-day alpine valley excursion and mountain viewpoints.' },
        { day: 3, stops: ['Hadimba Temple', 'Vashisht'], description: 'Cultural temple circuit and riverside leisure afternoon.' },
        { day: 4, stops: ['Kullu Valley', 'Departure Point'], description: 'Scenic return journey via Kullu valley stopover.' },
      ],
      departures: [
        { date: futureDateIST(15), capacity: 24, bookedSeats: 0 },
        { date: futureDateIST(45), capacity: 24, bookedSeats: 0 },
      ],
    },
    {
      title: 'Himachal Scenic Pass & Kasol Valley Tour',
      slug: 'himachal-scenic-pass-tour',
      destinationSlug: 'manali-alpine-valley',
      vehicleReg: 'HP01TN1001',
      description:
        'Extended Himalayan ridge itinerary connecting Manali, Naggar Castle, and the serene Parvati river pine valley.',
      imageUrl: '/images/hero-alpine.jpg',
      days: 5,
      nights: 4,
      pricePaise: 1899900,
      pickupPoints: ['Delhi Majnu Ka Tila', 'Ambala Cantt'],
      facilities: ['Recliner Coach', 'Mountain Guide', 'Scenic Viewpoint Halts'],
      itinerary: [
        { day: 1, stops: ['Aut Tunnel', 'Kullu'], description: 'Check in and unwind along the Beas riverside.' },
        { day: 2, stops: ['Naggar Castle', 'Jana Falls'], description: 'Explore heritage wooden architecture and waterfall trails.' },
        { day: 3, stops: ['Solang Ropeway Point', 'Atal Tunnel'], description: 'High-altitude pass excursion with snow vistas.' },
        { day: 4, stops: ['Kasol', 'Manikaran'], description: 'Pine valley walk and riverside cultural visit.' },
        { day: 5, stops: ['Bhuntar', 'Departure'], description: 'Morning departure back to pickup hub.' },
      ],
      departures: [
        { date: futureDateIST(25), capacity: 24, bookedSeats: 0 },
        { date: futureDateIST(55), capacity: 24, bookedSeats: 0 },
      ],
    },
    {
      title: 'South Goa Turquoise Bay & Cove Retreat',
      slug: 'south-goa-turquoise-retreat',
      destinationSlug: 'goa-emerald-coast',
      vehicleReg: 'GA03TN2002',
      description:
        'Discover tranquil crescent beaches, palm-lined cliffs, Cabo de Rama Fort, and golden-hour shoreline drives.',
      imageUrl: '/images/dest-coastal-bay.jpg',
      days: 3,
      nights: 2,
      pricePaise: 1149900,
      pickupPoints: ['Madgaon Railway Station', 'Dabolim Airport Gate'],
      facilities: ['AC Tempo Traveller', 'Beach Transfers', 'Sunset Point Stops'],
      itinerary: [
        { day: 1, stops: ['Colva Beach', 'Benaulim'], description: 'Coastal arrival and sunset shoreline stroll.' },
        { day: 2, stops: ['Palolem Bay', 'Cabo de Rama'], description: 'Turquoise lagoon visit and cliffside fort panorama.' },
        { day: 3, stops: ['Fontainhas', 'Departure'], description: 'Latin quarter heritage walk before drop-off.' },
      ],
      departures: [
        { date: futureDateIST(15), capacity: 12, bookedSeats: 0 },
        { date: futureDateIST(45), capacity: 12, bookedSeats: 0 },
      ],
    },
    {
      title: 'North & Old Goa Heritage Coast Explorer',
      slug: 'goa-heritage-coast-explorer',
      destinationSlug: 'goa-emerald-coast',
      vehicleReg: 'GA03TN2002',
      description:
        'A balanced 4-day coastal circuit pairing Aguada cliffs, Old Goa basilicas, spice plantations, and emerald coves.',
      imageUrl: '/images/dest-coastal-bay.jpg',
      days: 4,
      nights: 3,
      pricePaise: 1449900,
      pickupPoints: ['Panjim Kadamba Stand', 'Thivim Railway Station'],
      facilities: ['AC Tempo Traveller', 'Local Tour Escort', 'All Transfers Included'],
      itinerary: [
        { day: 1, stops: ['Fort Aguada', 'Sinquerim'], description: 'Arrive and watch sunset from the sea-facing ramparts.' },
        { day: 2, stops: ['Vagator Cliffs', 'Chapora'], description: 'Scenic coastal drive across northern headlands.' },
        { day: 3, stops: ['Old Goa Basilica', 'Ponda'], description: 'UNESCO heritage churches and aromatic spice gardens.' },
        { day: 4, stops: ['Miramar', 'Dona Paula'], description: 'Morning bay view before onward departure.' },
      ],
      departures: [
        { date: futureDateIST(25), capacity: 12, bookedSeats: 0 },
        { date: futureDateIST(55), capacity: 12, bookedSeats: 0 },
      ],
    },
    {
      title: 'Udaipur Lake Pichola & City Palace Classic',
      slug: 'udaipur-lake-pichola-classic',
      destinationSlug: 'udaipur-royal-lakes',
      vehicleReg: 'RJ27TN3003',
      description:
        'Intimate small-group heritage circuit covering Lake Pichola, City Palace courtyards, and Sajjangarh hill sunsets.',
      imageUrl: '/images/dest-heritage-lake.jpg',
      days: 3,
      nights: 2,
      pricePaise: 1299900,
      pickupPoints: ['Udaipur City Railway Station', 'Maharana Pratap Airport'],
      facilities: ['Chauffeur-Driven SUV', 'Monument Transfers', 'Sunset Hill Drive'],
      itinerary: [
        { day: 1, stops: ['Fateh Sagar Lake', 'Saheliyon Ki Bari'], description: 'Arrive and explore royal lakeside gardens.' },
        { day: 2, stops: ['City Palace', 'Lake Pichola'], description: 'Guided sandstone palace circuit and sunset ghat walk.' },
        { day: 3, stops: ['Monsoon Palace', 'Departure'], description: 'Morning Aravalli ridge panorama and drop-off.' },
      ],
      departures: [
        { date: futureDateIST(15), capacity: 6, bookedSeats: 0 },
        { date: futureDateIST(45), capacity: 6, bookedSeats: 0 },
      ],
    },
    {
      title: 'Mewar Royal Forts & Udaipur Lakes Circuit',
      slug: 'mewar-royal-forts-circuit',
      destinationSlug: 'udaipur-royal-lakes',
      vehicleReg: 'RJ27TN3003',
      description:
        'Five-day architectural journey linking Udaipur lakes with Kumbhalgarh ramparts and Chittorgarh citadel.',
      imageUrl: '/images/dest-heritage-lake.jpg',
      days: 5,
      nights: 4,
      pricePaise: 2199900,
      pickupPoints: ['Udaipur City Railway Station', 'Jaipur Junction Express Pick'],
      facilities: ['Private SUV Fleet', 'Heritage Circuit Support', 'Flexible Pickup'],
      itinerary: [
        { day: 1, stops: ['Ambrai Ghat', 'Bagore Ki Haveli'], description: 'Evening lakeside promenade and cultural heritage.' },
        { day: 2, stops: ['City Palace', 'Jagdish Temple'], description: 'Royal courtyard exploration and old city lanes.' },
        { day: 3, stops: ['Eklingji', 'Kumbhalgarh Fort'], description: 'Day trip to the great wall of Mewar.' },
        { day: 4, stops: ['Chittorgarh Citadel', 'Padmini Palace'], description: 'Historic fort tour with scenic countryside return.' },
        { day: 5, stops: ['Badi Lake', 'Departure'], description: 'Tranquil lake morning before drop-off.' },
      ],
      departures: [
        { date: futureDateIST(25), capacity: 6, bookedSeats: 0 },
        { date: futureDateIST(55), capacity: 6, bookedSeats: 0 },
      ],
    },
  ];

  for (const spec of packageSpecs) {
    const destinationId = destinationMap[spec.destinationSlug]._id;
    const vehicleId = vehicleMap[spec.vehicleReg]._id;

    const existing = await Package.findOne({ slug: spec.slug });
    const sharedFields = {
      title: spec.title,
      slug: spec.slug,
      destinationId,
      vehicleId,
      description: spec.description,
      imageUrl: spec.imageUrl,
      days: spec.days,
      nights: spec.nights,
      pricePaise: spec.pricePaise,
      pickupPoints: spec.pickupPoints,
      facilities: spec.facilities,
      itinerary: spec.itinerary,
      active: true,
    };

    if (existing) {
      // Preserve existing departures and bookedSeats on idempotent re-seed
      await Package.updateOne({ _id: existing._id }, { $set: sharedFields });
    } else {
      await Package.create({
        ...sharedFields,
        departures: spec.departures,
      });
    }
  }

  return {
    users: await User.countDocuments(),
    destinations: await Destination.countDocuments(),
    vehicles: await Vehicle.countDocuments(),
    packages: await Package.countDocuments(),
  };
}

async function runCli() {
  await connectDB();
  try {
    const summary = await seedDatabase();
    console.log('Seed complete:', summary);
  } finally {
    await disconnectDB();
  }
}

const isMain =
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isMain) {
  runCli().catch((err) => {
    console.error('[SeedError]', err.message);
    process.exit(1);
  });
}
