# TravelMate – Tour Package Booking

Agencies publish curated tour packages and travellers browse, book, and review them.

## Tech Stack
- **Backend**: `express`, `mongoose`, `dotenv`, `bcrypt`, `jsonwebtoken`, `cors` (with `mongodb-memory-server` fallback for zero-config local runs)
- **Frontend**: `react`, `react-router-dom`, **Fetch API**, **Context API** (`AuthContext`, `ToastContext`), `lucide-react`, Vite

## Collections (Mongoose)
1. **User** (`traveller`, `agency`, `admin`) — `bcrypt` password hashing, JWT authentication
2. **Package** — title, destination, country, durationDays, price, startDate, endDate, seatLimit, seatsBooked, itinerary, highlights, inclusions, exclusions, averageRating, reviewCount, status
3. **Booking** — bookingCode, traveller, package, agency, seats, totalPrice, status (`confirmed` / `cancelled`), atomic seat reservation & cancellation release
4. **Review** — package, user, booking, rating (1–5), title, comment, isVerifiedBooking, with package `averageRating` & distribution calculated via Mongoose `$match` / `$group` aggregation

## Running Locally

```bash
cd travelmate
npm run install:all
npm run build
npm start
```

Or run backend and frontend dev servers separately:
```bash
# Terminal 1 (API on http://localhost:5000)
npm --prefix travelmate run dev:backend

# Terminal 2 (Vite React app on http://localhost:5173)
npm --prefix travelmate run dev:frontend
```

Run automated backend integration tests:
```bash
npm --prefix travelmate test
```

## Demo Accounts (Password: `password123`)
- **Traveller**: `traveller@travelmate.com`
- **Agency (Horizon Expeditions)**: `agency@travelmate.com`
- **Agency (Sakura Trails Co.)**: `kyoto@travelmate.com`
- **Admin**: `admin@travelmate.com`
