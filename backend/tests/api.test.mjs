import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabaseIfEmpty } from '../src/utils/seedData.js';

let mongod;
let server;
let baseUrl;

async function api(path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  return { status: res.status, data };
}

async function runTests() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await seedDatabaseIfEmpty({ force: true });

  const app = createApp();
  server = app.listen(0);
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}/api`;

  console.log(`[Test] Running TravelMate API suite on ${baseUrl}`);

  // 1. Health check
  const health = await api('/health');
  assert.equal(health.status, 200);
  assert.equal(health.data.status, 'ok');

  // 2. Login seeded accounts (Traveller, Agency, Admin)
  const travLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'traveller@travelmate.com', password: 'password123' },
  });
  assert.equal(travLogin.status, 200);
  assert.ok(travLogin.data.token);
  assert.equal(travLogin.data.user.role, 'traveller');
  const travToken = travLogin.data.token;

  const agencyLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'agency@travelmate.com', password: 'password123' },
  });
  assert.equal(agencyLogin.status, 200);
  assert.equal(agencyLogin.data.user.role, 'agency');
  const agencyToken = agencyLogin.data.token;

  const adminLogin = await api('/auth/login', {
    method: 'POST',
    body: { email: 'admin@travelmate.com', password: 'password123' },
  });
  assert.equal(adminLogin.status, 200);
  assert.equal(adminLogin.data.user.role, 'admin');
  const adminToken = adminLogin.data.token;

  // 3. Register new traveller
  const regRes = await api('/auth/register', {
    method: 'POST',
    body: {
      name: 'Samir Patel',
      email: 'samir@example.com',
      password: 'password123',
      role: 'traveller',
    },
  });
  assert.equal(regRes.status, 201);
  assert.equal(regRes.data.user.role, 'traveller');
  const newTravToken = regRes.data.token;

  // 4. Search packages by destination, duration & budget
  const kyotoSearch = await api('/packages?destination=Kyoto&maxBudget=1600&maxDuration=7');
  assert.equal(kyotoSearch.status, 200);
  assert.ok(kyotoSearch.data.packages.length >= 1);
  assert.ok(kyotoSearch.data.packages.every((p) => p.price <= 1600 && p.durationDays <= 7));

  // 5. Role guard: traveller cannot create package
  const forbiddenCreate = await api('/packages', {
    method: 'POST',
    token: travToken,
    body: { title: 'Unauthorized' },
  });
  assert.equal(forbiddenCreate.status, 403);

  // 6. Agency creates a tour package with itinerary, dates, price & seatLimit
  const start = new Date(Date.now() + 10 * 86400000).toISOString();
  const end = new Date(Date.now() + 13 * 86400000).toISOString();
  const createdPkg = await api('/packages', {
    method: 'POST',
    token: agencyToken,
    body: {
      title: 'Dolomites Alpine Lakes Circuit',
      destination: 'Cortina d Ampezzo',
      country: 'Italy',
      durationDays: 4,
      price: 1200,
      startDate: start,
      endDate: end,
      seatLimit: 5,
      category: 'Mountain & Trek',
      summary: 'Turquoise alpine lakes and jagged Dolomite ridges.',
      description: 'Four guided days through Lago di Braies and Tre Cime.',
      highlights: ['Tre Cime loop', 'Lago di Braies sunrise'],
      inclusions: ['Mountain rifugio stays', 'Breakfast & dinner'],
      itinerary: [
        {
          day: 1,
          title: 'Arrival in Cortina',
          description: 'Check in and warm-up ridge walk.',
          activities: ['Orientation', 'Welcome dinner'],
        },
        {
          day: 2,
          title: 'Tre Cime di Lavaredo',
          description: 'Full circuit around the iconic three peaks.',
          activities: ['Tre Cime trek'],
        },
      ],
    },
  });
  assert.equal(createdPkg.status, 201);
  const pkgId = createdPkg.data.package._id;
  assert.equal(createdPkg.data.package.availableSeats, 5);

  // 7. Agency role cannot book packages (403 Forbidden)
  const selfBook = await api('/bookings', {
    method: 'POST',
    token: agencyToken,
    body: { packageId: pkgId, seats: 1 },
  });
  assert.equal(selfBook.status, 403);

  // 8. Seat validation: cannot book 6 seats when seatLimit is 5
  const overBook = await api('/bookings', {
    method: 'POST',
    token: newTravToken,
    body: { packageId: pkgId, seats: 6, contactName: 'Samir Patel', contactEmail: 'samir@example.com' },
  });
  assert.equal(overBook.status, 400);

  // 9. Valid booking of 3 seats
  const book1 = await api('/bookings', {
    method: 'POST',
    token: newTravToken,
    body: { packageId: pkgId, seats: 3, contactName: 'Samir Patel', contactEmail: 'samir@example.com' },
  });
  assert.equal(book1.status, 201);
  assert.equal(book1.data.booking.totalPrice, 3600);
  assert.equal(book1.data.availableSeats, 2);
  const bookingId = book1.data.booking._id;

  // 10. Second booking trying 3 seats fails because only 2 left
  const book2Fail = await api('/bookings', {
    method: 'POST',
    token: travToken,
    body: { packageId: pkgId, seats: 3, contactName: 'Maya Lin', contactEmail: 'traveller@travelmate.com' },
  });
  assert.equal(book2Fail.status, 400);

  // 11. Cancel booking -> releases 3 seats back to 5
  const cancelRes = await api(`/bookings/${bookingId}/cancel`, {
    method: 'PATCH',
    token: newTravToken,
    body: { reason: 'Change of plans' },
  });
  assert.equal(cancelRes.status, 200);
  assert.equal(cancelRes.data.booking.status, 'cancelled');

  const pkgAfterCancel = await api(`/packages/${pkgId}`);
  assert.equal(pkgAfterCancel.data.package.availableSeats, 5);

  // 12. Re-book 2 seats for review & analytics verification
  const bookRe = await api('/bookings', {
    method: 'POST',
    token: newTravToken,
    body: { packageId: pkgId, seats: 2, contactName: 'Samir Patel', contactEmail: 'samir@example.com' },
  });
  assert.equal(bookRe.status, 201);

  // 13. Reviews & Mongoose aggregation recalculation
  const rev1 = await api(`/packages/${pkgId}/reviews`, {
    method: 'POST',
    token: newTravToken,
    body: { rating: 5, title: 'Spectacular peaks', comment: 'Loved every single step!' },
  });
  assert.equal(rev1.status, 201);
  assert.equal(rev1.data.review.isVerifiedBooking, true);
  assert.equal(rev1.data.ratingSummary.averageRating, 5);
  assert.equal(rev1.data.ratingSummary.reviewCount, 1);

  const rev2 = await api(`/packages/${pkgId}/reviews`, {
    method: 'POST',
    token: travToken,
    body: { rating: 3, title: 'Good but steep', comment: 'Great guide, intense climbs.' },
  });
  assert.equal(rev2.status, 201);
  assert.equal(rev2.data.ratingSummary.averageRating, 4);
  assert.equal(rev2.data.ratingSummary.reviewCount, 2);

  // 14. Agency dashboard analytics via aggregation
  const analytics = await api('/bookings/agency/analytics', { token: agencyToken });
  assert.equal(analytics.status, 200);
  assert.ok(analytics.data.overview.totalRevenue > 0);
  assert.ok(analytics.data.packageBreakdown.some((p) => p._id === pkgId && p.revenue === 2400));

  // 15. Admin overview & role guard
  const nonAdminForbidden = await api('/admin/overview', { token: travToken });
  assert.equal(nonAdminForbidden.status, 403);

  const adminOverview = await api('/admin/overview', { token: adminToken });
  assert.equal(adminOverview.status, 200);
  assert.ok(adminOverview.data.overview.platformRevenue > 0);
  assert.ok(adminOverview.data.topAgencies.length > 0);

  console.log('[Test] All 15 TravelMate API integration assertions passed!');
}

runTests()
  .catch((err) => {
    console.error('[Test] FAILED:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (server) server.close();
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });
