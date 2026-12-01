import { User } from '../models/User.js';
import { Package } from '../models/Package.js';
import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d;
}

export async function seedDatabaseIfEmpty({ force = false } = {}) {
  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !force) {
    return { seeded: false, message: 'Database already populated' };
  }

  if (force) {
    await Promise.all([
      Review.deleteMany({}),
      Booking.deleteMany({}),
      Package.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  // 1. Create Users (Admin, Agencies, Travellers)
  const admin = await User.create({
    name: 'Aarav Mehta',
    email: 'admin@travelmate.com',
    password: 'password123',
    role: 'admin',
    phone: '+91 98100 10001',
    location: 'Mumbai, India',
    isVerified: true,
  });

  const [horizonAgency, kyotoAgency, summitAgency] = await User.create([
    {
      name: 'Elena Rostova',
      email: 'agency@travelmate.com',
      password: 'password123',
      role: 'agency',
      agencyName: 'Horizon Expeditions',
      agencyDescription:
        'Boutique cultural & alpine expeditions curated by local historians and certified mountain guides.',
      phone: '+41 44 580 2210',
      location: 'Zurich, Switzerland',
      isVerified: true,
    },
    {
      name: 'Kenji Takahashi',
      email: 'kyoto@travelmate.com',
      password: 'password123',
      role: 'agency',
      agencyName: 'Sakura Trails Co.',
      agencyDescription:
        'Authentic Japanese heritage, culinary walks, and slow-travel ryokan retreats.',
      phone: '+81 75 555 0194',
      location: 'Kyoto, Japan',
      isVerified: true,
    },
    {
      name: 'Rohan Kapoor',
      email: 'himalaya@travelmate.com',
      password: 'password123',
      role: 'agency',
      agencyName: 'Summit & Soul Adventures',
      agencyDescription:
        'High-altitude treks, coastal escapes, and small-group eco-tours across Asia & Patagonia.',
      phone: '+91 98201 44520',
      location: 'Leh & New Delhi, India',
      isVerified: true,
    },
  ]);

  const [maya, liam, priya, daniel] = await User.create([
    {
      name: 'Maya Lin',
      email: 'traveller@travelmate.com',
      password: 'password123',
      role: 'traveller',
      phone: '+1 415 555 0132',
      location: 'San Francisco, USA',
    },
    {
      name: 'Liam OConnor',
      email: 'liam@travelmate.com',
      password: 'password123',
      role: 'traveller',
      phone: '+44 20 7946 0921',
      location: 'London, UK',
    },
    {
      name: 'Priya Nair',
      email: 'priya@travelmate.com',
      password: 'password123',
      role: 'traveller',
      phone: '+91 98450 77812',
      location: 'Bengaluru, India',
    },
    {
      name: 'Daniel Alvarez',
      email: 'daniel@travelmate.com',
      password: 'password123',
      role: 'traveller',
      phone: '+34 612 345 678',
      location: 'Madrid, Spain',
    },
  ]);

  const now = new Date();

  // 2. Create 8 Rich Tour Packages
  const createdPackages = await Package.create([
    {
      title: 'Kyoto Heritage & Arashiyama Tea Sanctuary',
      destination: 'Kyoto',
      country: 'Japan',
      durationDays: 6,
      price: 1480,
      startDate: addDays(now, 24),
      endDate: addDays(now, 29),
      seatLimit: 14,
      seatsBooked: 0,
      category: 'Cultural',
      summary:
        'Six slow-paced days wandering cedar temples, private Uji tea ceremonies, and lantern-lit Gion alleyways.',
      description:
        'Experience Kyoto beyond the postcard crowds. Stay in a restored machiya guesthouse, walk the Philosopher’s Path at dawn, cycle through Arashiyama bamboo groves, and dine on seasonal kaiseki prepared by third-generation chefs.',
      coverImage:
        'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Private morning access to a Zen rock garden',
        'Hands-on matcha whisking in Uji tea estates',
        'Traditional tatami ryokan stay with onsen bath',
        'Evening culinary stroll through Nishiki & Gion',
      ],
      inclusions: [
        '5 nights boutique ryokan & machiya stay',
        'Daily breakfast & 3 curated kaiseki dinners',
        'All temple passes & local rail transfers',
        'Bilingual cultural specialist guide',
      ],
      exclusions: ['International airfare', 'Travel insurance', 'Personal souvenirs'],
      itinerary: [
        {
          day: 1,
          title: 'Arrival & Lantern Walk in Gion',
          description:
            'Check into your wooden machiya townhouse followed by an atmospheric twilight walk along Shirakawa Canal.',
          activities: ['Machiya check-in', 'Gion heritage walk', 'Welcome izakaya dinner'],
          meals: 'Dinner',
          accommodation: 'Gion Heritage Machiya',
        },
        {
          day: 2,
          title: 'Fushimi Inari Dawn & Uji Tea Estates',
          description:
            'Beat the crowds up Mount Inari’s vermilion torii trails before heading south to Uji for a private tea harvest tasting.',
          activities: ['Fushimi Inari hike', 'Uji tea farm tour', 'Byodo-in Temple'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Gion Heritage Machiya',
        },
        {
          day: 3,
          title: 'Arashiyama Bamboo & River Gorge',
          description:
            'Morning e-bike ride through Sagano bamboo forests and serene riverside Zen temples.',
          activities: ['Bamboo Grove walk', 'Tenryu-ji Garden', 'Hozu River viewpoint'],
          meals: 'Breakfast',
          accommodation: 'Arashiyama Onsen Ryokan',
        },
        {
          day: 4,
          title: 'Philosopher’s Path & Kintsugi Studio',
          description:
            'Visit Nanzen-ji aqueducts, Nishiki market tasting stalls, and a kintsugi gold-joinery studio.',
          activities: ['Nanzen-ji Temple', 'Nishiki Market tour', 'Kintsugi workshop'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Arashiyama Onsen Ryokan',
        },
        {
          day: 5,
          title: 'Nara Deer Park & Todai-ji Excursion',
          description:
            'Day trip to Japan’s ancient capital Nara to marvel at the Great Buddha Hall and forested Kasuga Taisha.',
          activities: ['Todai-ji Temple', 'Kasuga Shrine lanterns', 'Farewell kaiseki'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Gion Heritage Machiya',
        },
        {
          day: 6,
          title: 'Morning Zen Meditation & Departure',
          description:
            'Closing guided meditation session with a local monk before transfer to Kyoto Station.',
          activities: ['Zazen meditation', 'Station transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: kyotoAgency._id,
      status: 'published',
    },
    {
      title: 'Swiss Alps Glacier Express & Zermatt Ridge',
      destination: 'Zermatt & Interlaken',
      country: 'Switzerland',
      durationDays: 7,
      price: 2350,
      startDate: addDays(now, 32),
      endDate: addDays(now, 38),
      seatLimit: 12,
      seatsBooked: 0,
      category: 'Mountain & Trek',
      summary:
        'Panoramic rail journeys, alpine ridge hikes facing the Matterhorn, and glacial lake cruises.',
      description:
        'Traverse Switzerland’s most dramatic high-alpine passes by panoramic train and foot. Stay in timber chalets overlooking snow-dusted peaks, ride the Gornergrat cogwheel railway, and savor raclette in high mountain huts.',
      coverImage:
        'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'First-class Glacier Express panoramic carriage',
        'Sunrise hike at Riffelsee reflecting the Matterhorn',
        'Jungfraujoch Top of Europe excursion',
        'Lake Brienz emerald kayak & cruise afternoon',
      ],
      inclusions: [
        '6 nights 4-star alpine chalet accommodation',
        'Swiss Travel Pass & Glacier Express reservation',
        'Daily alpine breakfast & 2 fondue dinners',
        'Certified International Mountain Leader',
      ],
      exclusions: ['Flights to Zurich', 'Cable car add-ons', 'Lunches'],
      itinerary: [
        {
          day: 1,
          title: 'Zurich to Lucerne Lakeside Welcome',
          description: 'Scenic train transfer to Lucerne with Chapel Bridge walk and lakeside welcome dinner.',
          activities: ['Lucerne old town', 'Lake Lucerne promenade'],
          meals: 'Dinner',
          accommodation: 'Hotel Des Balances Lucerne',
        },
        {
          day: 2,
          title: 'Interlaken & Lauterbrunnen Valley',
          description: 'Explore 72 waterfalls in Lauterbrunnen and ride up to car-free Murren.',
          activities: ['Staubbach Falls', 'Murren cliff walk'],
          meals: 'Breakfast',
          accommodation: 'Chalet Victoria Interlaken',
        },
        {
          day: 3,
          title: 'Jungfraujoch High Alpine Ice Palace',
          description: 'Ascend to Europe’s highest railway station at 3,454m amidst eternal glaciers.',
          activities: ['Eiger Express gondola', 'Aletsch Glacier overlook'],
          meals: 'Breakfast',
          accommodation: 'Chalet Victoria Interlaken',
        },
        {
          day: 4,
          title: 'Panoramic Ride to Zermatt',
          description: 'Arrive in electric-only Zermatt beneath the unmistakable silhouette of the Matterhorn.',
          activities: ['Village heritage walk', 'Gorner Gorge trail'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Matterhorn Lodge Zermatt',
        },
        {
          day: 5,
          title: 'Gornergrat & Five Lakes Trail',
          description: 'Hike the crystalline Five Lakes alpine circuit with picnic stops facing Monte Rosa.',
          activities: ['Gornergrat railway', 'Riffelsee photography'],
          meals: 'Breakfast',
          accommodation: 'Matterhorn Lodge Zermatt',
        },
        {
          day: 6,
          title: 'Glacier Express to St. Moritz',
          description: 'Cross 291 bridges and the Oberalp Pass in floor-to-ceiling glass carriages.',
          activities: ['Glacier Express journey', 'Engadin valley stroll'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Engadin Boutique Hotel',
        },
        {
          day: 7,
          title: 'Bernina Express Viewpoint & Zurich Return',
          description: 'Morning lakeside espresso before direct rail return to Zurich Airport.',
          activities: ['Zurich rail transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: horizonAgency._id,
      status: 'published',
    },
    {
      title: 'Amalfi Coast & Capri Cliffside Sail',
      destination: 'Amalfi & Positano',
      country: 'Italy',
      durationDays: 5,
      price: 1650,
      startDate: addDays(now, 18),
      endDate: addDays(now, 22),
      seatLimit: 16,
      seatsBooked: 0,
      category: 'Luxury',
      summary:
        'Cliffside lemon groves, Path of the Gods trek, and private wooden gozzo boat charter around Capri.',
      description:
        'Bask in Mediterranean light from Sorrento to Ravello. Walk ancient stone mule tracks high above Positano, taste organic limoncello in family orchards, and anchor off Capri’s Faraglioni sea stacks.',
      coverImage:
        'https://images.unsplash.com/photo-1533105079780-92b9be482077?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Private wooden gozzo boat day around Capri',
        'Guided Path of the Gods coastal hike',
        'Ravello Villa Cimbrone gardens & concert',
        'Cliffside pasta-making masterclass',
      ],
      inclusions: [
        '4 nights sea-view boutique villa stay',
        'Private boat charter & skipper',
        'Daily breakfast & 2 coastal dinners',
        'All private transfers from Naples',
      ],
      exclusions: ['Flights', 'Blue Grotto entry fee', 'Personal drinks'],
      itinerary: [
        {
          day: 1,
          title: 'Naples Arrival & Sorrento Sunset',
          description: 'Coastal drive to Sorrento with welcome aperitivo overlooking the Bay of Naples.',
          activities: ['Marina Grande walk', 'Sunset aperitivo'],
          meals: 'Dinner',
          accommodation: 'Villa Massa Sorrento',
        },
        {
          day: 2,
          title: 'Capri & Faraglioni Boat Charter',
          description: 'Sail across turquoise coves, swim near the White Grotto, and explore Anacapri.',
          activities: ['Gozzo boat cruise', 'Monte Solaro chairlift'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Villa Massa Sorrento',
        },
        {
          day: 3,
          title: 'Path of the Gods to Positano',
          description: 'Walk the celebrated Sentiero degli Dei ridge before descending 1,700 steps into Positano.',
          activities: ['Sentiero degli Dei hike', 'Spiaggia Grande'],
          meals: 'Breakfast',
          accommodation: 'Casa Albertina Positano',
        },
        {
          day: 4,
          title: 'Amalfi Lemon Groves & Ravello',
          description: 'Tour terraced Amalfi lemon farms and stroll Ravello’s clifftop Villa Rufolo.',
          activities: ['Lemon orchard tasting', 'Ravello terrace walk', 'Cooking class'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Casa Albertina Positano',
        },
        {
          day: 5,
          title: 'Morning Espresso & Naples Transfer',
          description: 'Relaxed morning terrace breakfast before transfer to Naples Centrale.',
          activities: ['Naples transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: horizonAgency._id,
      status: 'published',
    },
    {
      title: 'Bali Ubud Jungle & Nusa Penida Reef Escape',
      destination: 'Ubud & Nusa Penida',
      country: 'Indonesia',
      durationDays: 5,
      price: 790,
      startDate: addDays(now, 14),
      endDate: addDays(now, 18),
      seatLimit: 18,
      seatsBooked: 0,
      category: 'Beach & Island',
      summary:
        'Emerald rice terraces, sacred water purification temples, and snorkeling with manta rays.',
      description:
        'Balance mindful mornings in Ubud’s rainforest canopy with vibrant coastal adventure on Nusa Penida. Designed for solo travellers and small groups seeking warmth, nature, and local connection.',
      coverImage:
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Sunrise Tegallalang rice terrace walk',
        'Tirta Empul water temple purification ritual',
        'Nusa Penida Manta Point snorkel trip',
        'Balinese spice & culinary workshop',
      ],
      inclusions: [
        '4 nights eco-resort & island villa stay',
        'Fast boat tickets & island SUV transfers',
        'Daily breakfast & 2 traditional feasts',
        'Snorkel gear & local Balinese guide',
      ],
      exclusions: ['Flights to Denpasar', 'Spa treatments', 'Visa on arrival'],
      itinerary: [
        {
          day: 1,
          title: 'Arrival in Ubud Rainforest Sanctuary',
          description: 'Airport pickup and evening Campuhan Ridge sunset walk.',
          activities: ['Campuhan Ridge walk', 'Welcome Balinese dinner'],
          meals: 'Dinner',
          accommodation: 'Ubud Canopy Villas',
        },
        {
          day: 2,
          title: 'Rice Terraces, Waterfalls & Temples',
          description: 'Explore Tegallalang terraces early, then visit Tirta Empul and Tibumana Waterfall.',
          activities: ['Tegallalang terraces', 'Tirta Empul', 'Waterfall swim'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Ubud Canopy Villas',
        },
        {
          day: 3,
          title: 'Fast Boat to Nusa Penida & Manta Snorkel',
          description: 'Cross to Nusa Penida and boat out to Crystal Bay and Manta Point reefs.',
          activities: ['Manta Ray snorkeling', 'Crystal Bay sunset'],
          meals: 'Breakfast',
          accommodation: 'Penida Cliff Bungalows',
        },
        {
          day: 4,
          title: 'Kelingking Cliff & Broken Beach',
          description: 'Scenic coastal viewpoints and relaxed beach club farewell evening.',
          activities: ['Kelingking overlook', 'Angel’s Billabong', 'Farewell bonfire'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Penida Cliff Bungalows',
        },
        {
          day: 5,
          title: 'Return to Bali & Airport Transfer',
          description: 'Morning boat back to Sanur harbor and onward airport drop-off.',
          activities: ['Sanur boat return'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: summitAgency._id,
      status: 'published',
    },
    {
      title: 'Ladakh High Passes & Pangong Starlight Expedition',
      destination: 'Leh & Ladakh',
      country: 'India',
      durationDays: 8,
      price: 920,
      startDate: addDays(now, 40),
      endDate: addDays(now, 47),
      seatLimit: 12,
      seatsBooked: 0,
      category: 'Adventure',
      summary:
        'Cross Khardung La, stay beside electric-blue Pangong Lake, and visit ancient cliffside monasteries.',
      description:
        'A carefully acclimatized overland expedition across the Trans-Himalayan plateau. Discover centuries-old Buddhist gompas, Bactrian camel dunes in Nubra Valley, and crystal-clear Milky Way skies above Pangong Tso.',
      coverImage:
        'https://images.unsplash.com/photo-1544735716-392fe2489ffa?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Khardung La high mountain pass crossing',
        'Nubra Valley sand dunes & Diskit Monastery',
        'Stargazing camp beside Pangong Tso Lake',
        'Thiksey Monastery morning prayer chants',
      ],
      inclusions: [
        '7 nights heritage hotels & luxury glamping tents',
        '4x4 expedition vehicles with oxygen support',
        'Breakfast & dinner on all days',
        'Inner Line Permits & expedition captain',
      ],
      exclusions: ['Flights to Leh', 'Personal trekking gear', 'Lunches'],
      itinerary: [
        {
          day: 1,
          title: 'Leh Arrival & Full Acclimatization',
          description: 'Gentle rest day with herbal kahwa tea and short stroll to Shanti Stupa at dusk.',
          activities: ['Rest & hydration', 'Shanti Stupa sunset'],
          meals: 'Dinner',
          accommodation: 'Grand Dragon Heritage Leh',
        },
        {
          day: 2,
          title: 'Indus Valley Monasteries',
          description: 'Visit Hemis, Thiksey, and Shey Palace while gradually adjusting to 3,500m.',
          activities: ['Thiksey morning prayers', 'Hemis Museum'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Grand Dragon Heritage Leh',
        },
        {
          day: 3,
          title: 'Khardung La to Nubra Valley',
          description: 'Drive across one of the world’s highest motorable passes into Hunder’s silver dunes.',
          activities: ['Khardung La photo stop', 'Diskit Maitreya Buddha'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Nubra Organic Retreat',
        },
        {
          day: 4,
          title: 'Turtuk Border Village Heritage',
          description: 'Explore lush apricot orchards and Balti culture in India’s northernmost village.',
          activities: ['Turtuk village walk', 'Apricot farm visit'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Nubra Organic Retreat',
        },
        {
          day: 5,
          title: 'Shyok River Route to Pangong Tso',
          description: 'Dramatic canyon drive arriving at the shifting cobalt waters of Pangong Lake.',
          activities: ['Shyok Valley drive', 'Pangong lakeside sunset'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Pangong Starlight Camp',
        },
        {
          day: 6,
          title: 'Chang La Pass & Return to Leh',
          description: 'Sunrise along the Tibetan plateau before crossing Chang La back to Leh.',
          activities: ['Pangong sunrise', 'Chang La pass'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Grand Dragon Heritage Leh',
        },
        {
          day: 7,
          title: 'Sham Valley & Magnetic Hill',
          description: 'Visit Alchi’s 1,000-year-old murals and Sangam river confluence.',
          activities: ['Alchi Monastery', 'Leh bazaar shopping'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Grand Dragon Heritage Leh',
        },
        {
          day: 8,
          title: 'Leh Airport Departure',
          description: 'Early morning transfer for scenic flight over the Himalayan ranges.',
          activities: ['Airport transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: summitAgency._id,
      status: 'published',
    },
    {
      title: 'Marrakech Souks & Sahara Desert Luxury Camp',
      destination: 'Marrakech & Merzouga',
      country: 'Morocco',
      durationDays: 5,
      price: 1120,
      startDate: addDays(now, 21),
      endDate: addDays(now, 25),
      seatLimit: 12,
      seatsBooked: 0,
      category: 'Cultural',
      summary:
        'Vibrant medina riads, High Atlas cedar passes, and camel treks into Erg Chebbi dunes.',
      description:
        'Journey from Marrakech’s saffron-scented souks over the Tizi n’Tichka mountain pass to kasbahs and golden Sahara dunes. Sleep beneath canvas lanterns with Berber acoustic music around the fire.',
      coverImage:
        'https://images.unsplash.com/photo-1539020140153-e479b8c22e70?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Restored medina riad with rooftop mint tea',
        'UNESCO Ait Benhaddou mud-brick kasbah',
        'Sunset camel caravan into Erg Chebbi',
        'Berber desert camp stargazing dinner',
      ],
      inclusions: [
        '4 nights boutique riads & desert glamping',
        'Private air-conditioned overland van',
        'Daily breakfast & 3 traditional tagine dinners',
        'Local Moroccan storytellers & guides',
      ],
      exclusions: ['Airfare', 'Hammam spa upgrades', 'Tips'],
      itinerary: [
        {
          day: 1,
          title: 'Marrakech Medina & Jemaa el-Fnaa',
          description: 'Check into your courtyard riad and explore lantern-lit spice stalls.',
          activities: ['Medina orientation', 'Rooftop welcome dinner'],
          meals: 'Dinner',
          accommodation: 'Riad Jasmine Marrakech',
        },
        {
          day: 2,
          title: 'High Atlas & Ait Benhaddou',
          description: 'Cross the Tizi n’Tichka pass to the ancient fortified village of Ait Benhaddou.',
          activities: ['Atlas Mountain pass', 'Ait Benhaddou tour', 'Dades Gorge'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Xaluca Dades Kasbah',
        },
        {
          day: 3,
          title: 'Todra Gorge & Erg Chebbi Dunes',
          description: 'Walk between 300m limestone canyon walls before riding camels into the Sahara.',
          activities: ['Todra Canyon walk', 'Sunset camel trek'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Merzouga Luxury Desert Camp',
        },
        {
          day: 4,
          title: 'Dune Sunrise & Marrakech Return',
          description: 'Watch dawn paint the dunes gold before scenic return flight or drive.',
          activities: ['Sahara sunrise', 'Ouarzazate stop'],
          meals: 'Breakfast',
          accommodation: 'Riad Jasmine Marrakech',
        },
        {
          day: 5,
          title: 'Majorelle Gardens & Departure',
          description: 'Morning visit to Yves Saint Laurent’s cobalt gardens before airport transfer.',
          activities: ['Jardin Majorelle', 'Airport transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: horizonAgency._id,
      status: 'published',
    },
    {
      title: 'Patagonia Torres del Paine & Fitz Roy Circuit',
      destination: 'El Chalten & Puerto Natales',
      country: 'Chile & Argentina',
      durationDays: 9,
      price: 2690,
      startDate: addDays(now, 50),
      endDate: addDays(now, 58),
      seatLimit: 10,
      seatsBooked: 0,
      category: 'Wildlife',
      summary:
        'Granite spires, Perito Moreno calving glaciers, guanaco plains, and iconic Patagonian trails.',
      description:
        'Built for avid walkers who want iconic viewpoints without sacrificing warm lodges at night. Witness Perito Moreno’s thunderous ice walls, hike to Laguna de los Tres, and spot condors soaring over Torres del Paine.',
      coverImage:
        'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Base of the Towers day hike',
        'Perito Moreno glacier walkways & boat safari',
        'Laguna de los Tres Fitz Roy viewpoint',
        'Wildlife tracking for guanacos & Andean condors',
      ],
      inclusions: [
        '8 nights mountain eco-lodges',
        'National park passes & cross-border transfers',
        'All breakfasts, trail lunches & 4 dinners',
        'Patagonian naturalist guides',
      ],
      exclusions: ['Flights to El Calafate / Punta Arenas', 'Personal hiking poles'],
      itinerary: [
        {
          day: 1,
          title: 'El Calafate Arrival & Patagonian Steppe',
          description: 'Meet your expedition crew along Lago Argentino.',
          activities: ['Laguna Nimez birding', 'Briefing dinner'],
          meals: 'Dinner',
          accommodation: 'Posada Los Alamos',
        },
        {
          day: 2,
          title: 'Perito Moreno Glacier Catwalks',
          description: 'Full day witnessing towering blue ice walls calving into the canal.',
          activities: ['Glacier boardwalks', 'Ice-face boat cruise'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Posada Los Alamos',
        },
        {
          day: 3,
          title: 'Transfer to El Chalten',
          description: 'Drive Route 40 with Fitz Roy massif rising on the horizon.',
          activities: ['Chorrillo del Salto walk'],
          meals: 'Breakfast',
          accommodation: 'Destino Sur El Chalten',
        },
        {
          day: 4,
          title: 'Laguna de los Tres Summit Trail',
          description: 'Classic glacial lake trek right beneath Fitz Roy’s granite needles.',
          activities: ['Laguna de los Tres hike'],
          meals: 'Breakfast & Trail Lunch',
          accommodation: 'Destino Sur El Chalten',
        },
        {
          day: 5,
          title: 'Cerro Torre Valley Walk',
          description: 'Follow the Fitz Roy river canyon toward Laguna Torre.',
          activities: ['Laguna Torre trail'],
          meals: 'Breakfast & Trail Lunch',
          accommodation: 'Destino Sur El Chalten',
        },
        {
          day: 6,
          title: 'Cross into Chile & Puerto Natales',
          description: 'Scenic border crossing along the Southern Patagonian Ice Field edge.',
          activities: ['Fjord waterfront walk'],
          meals: 'Breakfast & Dinner',
          accommodation: 'Noi Indigo Patagonia',
        },
        {
          day: 7,
          title: 'Torres del Paine Base Hike',
          description: 'Ascend Ascencio Valley to the iconic three granite towers.',
          activities: ['Mirador Base Las Torres'],
          meals: 'Breakfast & Trail Lunch',
          accommodation: 'EcoCamp Patagonia',
        },
        {
          day: 8,
          title: 'French Valley & Grey Glacier Overlook',
          description: 'Catamaran across Lake Pehoe and panoramic glacier viewpoint.',
          activities: ['Pehoe catamaran', 'Cuernos viewpoint'],
          meals: 'Breakfast & Farewell Dinner',
          accommodation: 'EcoCamp Patagonia',
        },
        {
          day: 9,
          title: 'Punta Arenas Departure',
          description: 'Morning transfer south through windswept estancias.',
          activities: ['Airport transfer'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: summitAgency._id,
      status: 'published',
    },
    {
      title: 'Santorini Caldera & Milos Hidden Coves',
      destination: 'Santorini & Milos',
      country: 'Greece',
      durationDays: 3,
      price: 680,
      startDate: addDays(now, 12),
      endDate: addDays(now, 14),
      seatLimit: 16,
      seatsBooked: 0,
      category: 'City Escape',
      summary:
        'A crisp 3-day Aegean island hop featuring Oia sunset cliffs, volcanic vineyards, and Sarakiniko moonscape.',
      description:
        'Short on PTO? Maximise three golden days across the Cyclades. Taste Assyrtiko wines rooted in volcanic ash, walk Fira to Oia along the caldera rim, and sail past Milos’ chalk-white sea caves.',
      coverImage:
        'https://images.unsplash.com/photo-1570077188670-e3a8d69ac5ff?auto=format&fit=crop&w=1200&q=80',
      highlights: [
        'Caldera rim walk from Fira to Oia',
        'Volcanic wine tasting at sunset',
        'Milos Sarakiniko & Kleftiko sea cave swim',
      ],
      inclusions: [
        '2 nights whitewashed cave suite stay',
        'High-speed inter-island ferry',
        'Daily Mediterranean breakfast & sunset wine flight',
      ],
      exclusions: ['International flights', 'Dinners'],
      itinerary: [
        {
          day: 1,
          title: 'Santorini Caldera Walk & Wine Tasting',
          description: 'Walk the volcanic rim trail and toast sunset over the Aegean.',
          activities: ['Fira-Oia trail', 'Assyrtiko tasting'],
          meals: 'Breakfast',
          accommodation: 'Oia Cliff Suites',
        },
        {
          day: 2,
          title: 'Milos Catamaran & Kleftiko Caves',
          description: 'Morning ferry to Milos for half-day sail to pirate sea caves and Sarakiniko.',
          activities: ['Kleftiko snorkeling', 'Sarakiniko moonscape'],
          meals: 'Breakfast & Lunch',
          accommodation: 'Milos Harbor Boutique',
        },
        {
          day: 3,
          title: 'Plaka Morning & Departure',
          description: 'Coffee in Plaka old town before port or airport transfer.',
          activities: ['Plaka village walk'],
          meals: 'Breakfast',
          accommodation: 'Departure',
        },
      ],
      agency: kyotoAgency._id,
      status: 'published',
    },
  ]);

  const [kyotoPkg, swissPkg, amalfiPkg, baliPkg, ladakhPkg, moroccoPkg, patagoniaPkg, santoriniPkg] =
    createdPackages;

  // 3. Create Bookings (and atomically keep Package.seatsBooked accurate)
  const bookingsToSeed = [
    {
      bookingCode: 'TM-2026-1041',
      traveller: maya._id,
      package: kyotoPkg._id,
      agency: kyotoPkg.agency,
      seats: 2,
      pricePerSeat: kyotoPkg.price,
      totalPrice: kyotoPkg.price * 2,
      contactName: maya.name,
      contactEmail: maya.email,
      contactPhone: maya.phone,
      specialRequests: 'Vegetarian kaiseki option for 1 guest',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1042',
      traveller: liam._id,
      package: kyotoPkg._id,
      agency: kyotoPkg.agency,
      seats: 2,
      pricePerSeat: kyotoPkg.price,
      totalPrice: kyotoPkg.price * 2,
      contactName: liam.name,
      contactEmail: liam.email,
      contactPhone: liam.phone,
      specialRequests: 'Early check-in if available',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1043',
      traveller: priya._id,
      package: swissPkg._id,
      agency: swissPkg.agency,
      seats: 2,
      pricePerSeat: swissPkg.price,
      totalPrice: swissPkg.price * 2,
      contactName: priya.name,
      contactEmail: priya.email,
      contactPhone: priya.phone,
      specialRequests: 'Window seats on Glacier Express',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1044',
      traveller: daniel._id,
      package: amalfiPkg._id,
      agency: amalfiPkg.agency,
      seats: 3,
      pricePerSeat: amalfiPkg.price,
      totalPrice: amalfiPkg.price * 3,
      contactName: daniel.name,
      contactEmail: daniel.email,
      contactPhone: daniel.phone,
      specialRequests: '',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1045',
      traveller: maya._id,
      package: baliPkg._id,
      agency: baliPkg.agency,
      seats: 2,
      pricePerSeat: baliPkg.price,
      totalPrice: baliPkg.price * 2,
      contactName: maya.name,
      contactEmail: maya.email,
      contactPhone: maya.phone,
      specialRequests: 'Airport pickup details to follow',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1046',
      traveller: liam._id,
      package: ladakhPkg._id,
      agency: ladakhPkg.agency,
      seats: 1,
      pricePerSeat: ladakhPkg.price,
      totalPrice: ladakhPkg.price,
      contactName: liam.name,
      contactEmail: liam.email,
      contactPhone: liam.phone,
      specialRequests: 'Need trekking pole rental',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1047',
      traveller: priya._id,
      package: moroccoPkg._id,
      agency: moroccoPkg.agency,
      seats: 2,
      pricePerSeat: moroccoPkg.price,
      totalPrice: moroccoPkg.price * 2,
      contactName: priya.name,
      contactEmail: priya.email,
      contactPhone: priya.phone,
      specialRequests: '',
      status: 'cancelled',
      cancelledAt: addDays(now, -2),
      cancellationReason: 'Flight schedule changed',
    },
    {
      bookingCode: 'TM-2026-1048',
      traveller: daniel._id,
      package: patagoniaPkg._id,
      agency: patagoniaPkg.agency,
      seats: 2,
      pricePerSeat: patagoniaPkg.price,
      totalPrice: patagoniaPkg.price * 2,
      contactName: daniel.name,
      contactEmail: daniel.email,
      contactPhone: daniel.phone,
      specialRequests: 'Vegetarian trail lunches',
      status: 'confirmed',
    },
    {
      bookingCode: 'TM-2026-1049',
      traveller: maya._id,
      package: santoriniPkg._id,
      agency: santoriniPkg.agency,
      seats: 2,
      pricePerSeat: santoriniPkg.price,
      totalPrice: santoriniPkg.price * 2,
      contactName: maya.name,
      contactEmail: maya.email,
      contactPhone: maya.phone,
      specialRequests: '',
      status: 'confirmed',
    },
  ];

  const createdBookings = await Booking.create(bookingsToSeed);

  // Sync seatsBooked from confirmed bookings
  const seatSums = await Booking.aggregate([
    { $match: { status: 'confirmed' } },
    { $group: { _id: '$package', totalSeats: { $sum: '$seats' } } },
  ]);
  for (const row of seatSums) {
    await Package.findByIdAndUpdate(row._id, { seatsBooked: row.totalSeats });
  }

  // 4. Create Reviews & Recalculate Averages via Aggregation
  await Review.create([
    {
      package: kyotoPkg._id,
      user: maya._id,
      booking: createdBookings[0]._id,
      rating: 5,
      title: 'Unforgettable dawn temples and tea ceremony',
      comment:
        'Kenji’s team timed every temple visit before the tour buses arrived. The Uji tea farmer session and Arashiyama ryokan stay felt deeply personal.',
      isVerifiedBooking: true,
    },
    {
      package: kyotoPkg._id,
      user: liam._id,
      booking: createdBookings[1]._id,
      rating: 5,
      title: 'Seamless pacing and incredible kaiseki dinners',
      comment:
        'Loved the balance of guided history and free afternoons to wander Nishiki Market. Zero tourist traps.',
      isVerifiedBooking: true,
    },
    {
      package: swissPkg._id,
      user: priya._id,
      booking: createdBookings[2]._id,
      rating: 5,
      title: 'Glacier Express views left us speechless',
      comment:
        'Every rail connection ran like clockwork. Waking up to the Matterhorn from our chalet balcony was worth every penny.',
      isVerifiedBooking: true,
    },
    {
      package: swissPkg._id,
      user: daniel._id,
      rating: 4,
      title: 'Breathtaking alpine trails',
      comment:
        'Five Lakes trail was the highlight of my year. Pack layers because the ridge wind at Gornergrat gets crisp!',
      isVerifiedBooking: false,
    },
    {
      package: amalfiPkg._id,
      user: daniel._id,
      booking: createdBookings[3]._id,
      rating: 5,
      title: 'The private Capri boat charter was pure magic',
      comment:
        'Our skipper anchored in hidden turquoise coves far from crowded ferries. Positano steps are a workout, so wear good shoes.',
      isVerifiedBooking: true,
    },
    {
      package: baliPkg._id,
      user: maya._id,
      booking: createdBookings[4]._id,
      rating: 5,
      title: 'Swam with manta rays on day three!',
      comment:
        'Super friendly small group and our guide knew every quiet corner of Ubud before noon.',
      isVerifiedBooking: true,
    },
    {
      package: ladakhPkg._id,
      user: liam._id,
      booking: createdBookings[5]._id,
      rating: 5,
      title: 'Thoughtful acclimatization and unreal night skies',
      comment:
        'Having oxygen cylinders in every vehicle and a genuine rest day in Leh made 17,000ft passes feel comfortable and safe.',
      isVerifiedBooking: true,
    },
    {
      package: patagoniaPkg._id,
      user: daniel._id,
      booking: createdBookings[7]._id,
      rating: 5,
      title: 'Bucket-list trekking done right',
      comment:
        'Laguna de los Tres at sunrise with warm eco-lodge beds waiting afterward is unbeatable.',
      isVerifiedBooking: true,
    },
    {
      package: santoriniPkg._id,
      user: maya._id,
      booking: createdBookings[8]._id,
      rating: 4,
      title: 'Perfect 3-day island escape',
      comment:
        'Great pacing for a long weekend. Milos Sarakiniko looked like another planet.',
      isVerifiedBooking: true,
    },
  ]);

  for (const pkg of createdPackages) {
    await Review.recalculatePackageRating(pkg._id);
  }

  return {
    seeded: true,
    counts: {
      users: 8,
      packages: createdPackages.length,
      bookings: createdBookings.length,
      reviews: 9,
      adminId: admin._id.toString(),
    },
  };
}
