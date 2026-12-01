import crypto from 'crypto';
import mongoose from 'mongoose';
import { Booking } from '../models/Booking.js';
import { Package } from '../models/Package.js';

function generateBookingCode() {
  const random = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `TM-${new Date().getFullYear()}-${random}`;
}

export async function createBooking(req, res, next) {
  try {
    const { packageId, seats, contactName, contactEmail, contactPhone, specialRequests } =
      req.body;

    if (!mongoose.Types.ObjectId.isValid(packageId)) {
      return res.status(400).json({ message: 'Valid packageId is required.' });
    }

    const requestedSeats = Number(seats);
    if (!Number.isInteger(requestedSeats) || requestedSeats < 1) {
      return res.status(400).json({ message: 'Seats must be a whole number of at least 1.' });
    }

    const existingPkg = await Package.findById(packageId);
    if (!existingPkg) {
      return res.status(404).json({ message: 'Tour package not found.' });
    }
    if (existingPkg.status !== 'published') {
      return res.status(400).json({ message: 'This tour package is not open for booking.' });
    }
    if (existingPkg.agency.toString() === req.user._id.toString()) {
      return res
        .status(400)
        .json({ message: 'Agencies cannot book their own tour packages.' });
    }

    // Atomic seat validation & reservation to prevent race-condition overbooking
    const reservedPkg = await Package.findOneAndUpdate(
      {
        _id: existingPkg._id,
        status: 'published',
        $expr: {
          $lte: [{ $add: ['$seatsBooked', requestedSeats] }, '$seatLimit'],
        },
      },
      { $inc: { seatsBooked: requestedSeats } },
      { new: true }
    );

    if (!reservedPkg) {
      const remaining = Math.max(0, existingPkg.seatLimit - existingPkg.seatsBooked);
      return res.status(400).json({
        message:
          remaining === 0
            ? 'This tour package is completely sold out.'
            : `Only ${remaining} seat(s) remaining for this tour.`,
      });
    }

    try {
      const booking = await Booking.create({
        bookingCode: generateBookingCode(),
        traveller: req.user._id,
        package: reservedPkg._id,
        agency: reservedPkg.agency,
        seats: requestedSeats,
        pricePerSeat: reservedPkg.price,
        totalPrice: reservedPkg.price * requestedSeats,
        contactName: (contactName || req.user.name).trim(),
        contactEmail: (contactEmail || req.user.email).trim().toLowerCase(),
        contactPhone: (contactPhone || req.user.phone || '').trim(),
        specialRequests: (specialRequests || '').trim(),
        status: 'confirmed',
      });

      const populated = await Booking.findById(booking._id)
        .populate('package', 'title destination country durationDays startDate endDate coverImage price seatLimit seatsBooked')
        .populate('agency', 'name agencyName phone location');

      return res.status(201).json({
        booking: populated,
        availableSeats: Math.max(0, reservedPkg.seatLimit - reservedPkg.seatsBooked),
      });
    } catch (bookingErr) {
      // Roll back reserved seats if booking creation fails validation
      await Package.findByIdAndUpdate(reservedPkg._id, {
        $inc: { seatsBooked: -requestedSeats },
      });
      throw bookingErr;
    }
  } catch (err) {
    return next(err);
  }
}

export async function getMyBookings(req, res, next) {
  try {
    const bookings = await Booking.find({ traveller: req.user._id })
      .populate(
        'package',
        'title destination country durationDays startDate endDate coverImage price seatLimit seatsBooked averageRating'
      )
      .populate('agency', 'name agencyName phone location')
      .sort({ createdAt: -1 });

    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
}

export async function getAgencyBookings(req, res, next) {
  try {
    const { status, packageId } = req.query;
    const filter = req.user.role === 'admin' ? {} : { agency: req.user._id };

    if (status && ['confirmed', 'cancelled'].includes(status)) {
      filter.status = status;
    }
    if (packageId && mongoose.Types.ObjectId.isValid(packageId)) {
      filter.package = packageId;
    }

    const bookings = await Booking.find(filter)
      .populate('traveller', 'name email phone location')
      .populate('package', 'title destination country startDate endDate durationDays price seatLimit seatsBooked')
      .sort({ createdAt: -1 });

    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
}

export async function cancelBooking(req, res, next) {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid booking id.' });
    }

    const existing = await Booking.findById(id);
    if (!existing) {
      return res.status(404).json({ message: 'Booking not found.' });
    }

    const isTravellerOwner = existing.traveller.toString() === req.user._id.toString();
    const isAgencyOwner = existing.agency.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isTravellerOwner && !isAgencyOwner && !isAdmin) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking.' });
    }

    if (existing.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled.' });
    }

    // Atomic state transition prevents double-decrementing seats on concurrent requests
    const cancelledDoc = await Booking.findOneAndUpdate(
      { _id: existing._id, status: 'confirmed' },
      {
        status: 'cancelled',
        cancelledAt: new Date(),
        cancellationReason: (reason || 'Cancelled by user').trim(),
      },
      { new: true }
    );

    if (!cancelledDoc) {
      return res.status(400).json({ message: 'Booking could not be cancelled.' });
    }

    await Package.findByIdAndUpdate(existing.package, [
      {
        $set: {
          seatsBooked: {
            $max: [0, { $subtract: ['$seatsBooked', existing.seats] }],
          },
        },
      },
    ]);

    const cancelledBooking = await Booking.findById(cancelledDoc._id)
      .populate('package', 'title destination country startDate endDate durationDays coverImage price seatLimit seatsBooked')
      .populate('traveller', 'name email phone')
      .populate('agency', 'name agencyName');

    return res.json({
      message: 'Booking cancelled and seats released.',
      booking: cancelledBooking,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getAgencyAnalytics(req, res, next) {
  try {
    const agencyObjectId =
      req.user.role === 'admin' && req.query.agencyId && mongoose.Types.ObjectId.isValid(req.query.agencyId)
        ? new mongoose.Types.ObjectId(req.query.agencyId)
        : req.user._id;

    const packageMatch = { agency: agencyObjectId };
    const bookingMatch = { agency: agencyObjectId };

    const [pkgSummary, bookingSummary, perPackageAgg, monthlyRevenueAgg, recentBookings] =
      await Promise.all([
        Package.aggregate([
          { $match: packageMatch },
          {
            $group: {
              _id: null,
              totalPackages: { $sum: 1 },
              publishedPackages: {
                $sum: { $cond: [{ $eq: ['$status', 'published'] }, 1, 0] },
              },
              totalSeatCapacity: { $sum: '$seatLimit' },
              totalSeatsBooked: { $sum: '$seatsBooked' },
              avgPackageRating: {
                $avg: {
                  $cond: [{ $gt: ['$reviewCount', 0] }, '$averageRating', null],
                },
              },
            },
          },
        ]),
        Booking.aggregate([
          { $match: bookingMatch },
          {
            $group: {
              _id: null,
              totalBookings: { $sum: 1 },
              confirmedBookings: {
                $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
              },
              cancelledBookings: {
                $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
              },
              confirmedSeats: {
                $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$seats', 0] },
              },
              totalRevenue: {
                $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, '$totalPrice', 0] },
              },
              cancelledVolume: {
                $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, '$totalPrice', 0] },
              },
            },
          },
        ]),
        Package.aggregate([
          { $match: packageMatch },
          {
            $lookup: {
              from: 'bookings',
              localField: '_id',
              foreignField: 'package',
              as: 'bookings',
            },
          },
          {
            $project: {
              title: 1,
              destination: 1,
              country: 1,
              price: 1,
              seatLimit: 1,
              seatsBooked: 1,
              averageRating: 1,
              reviewCount: 1,
              status: 1,
              startDate: 1,
              confirmedBookingsCount: {
                $size: {
                  $filter: {
                    input: '$bookings',
                    as: 'b',
                    cond: { $eq: ['$$b.status', 'confirmed'] },
                  },
                },
              },
              revenue: {
                $sum: {
                  $map: {
                    input: {
                      $filter: {
                        input: '$bookings',
                        as: 'b',
                        cond: { $eq: ['$$b.status', 'confirmed'] },
                      },
                    },
                    as: 'cb',
                    in: '$$cb.totalPrice',
                  },
                },
              },
            },
          },
          { $sort: { revenue: -1, createdAt: -1 } },
        ]),
        Booking.aggregate([
          { $match: { ...bookingMatch, status: 'confirmed' } },
          {
            $group: {
              _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } },
              revenue: { $sum: '$totalPrice' },
              bookings: { $sum: 1 },
              seats: { $sum: '$seats' },
            },
          },
          { $sort: { _id: 1 } },
        ]),
        Booking.find(bookingMatch)
          .populate('traveller', 'name email')
          .populate('package', 'title destination startDate')
          .sort({ createdAt: -1 })
          .limit(8),
      ]);

    const pSum = pkgSummary[0] || {
      totalPackages: 0,
      publishedPackages: 0,
      totalSeatCapacity: 0,
      totalSeatsBooked: 0,
      avgPackageRating: 0,
    };

    const bSum = bookingSummary[0] || {
      totalBookings: 0,
      confirmedBookings: 0,
      cancelledBookings: 0,
      confirmedSeats: 0,
      totalRevenue: 0,
      cancelledVolume: 0,
    };

    const occupancyRate =
      pSum.totalSeatCapacity > 0
        ? Math.round((pSum.totalSeatsBooked / pSum.totalSeatCapacity) * 100)
        : 0;

    return res.json({
      overview: {
        totalPackages: pSum.totalPackages,
        publishedPackages: pSum.publishedPackages,
        totalBookings: bSum.totalBookings,
        confirmedBookings: bSum.confirmedBookings,
        cancelledBookings: bSum.cancelledBookings,
        totalSeatsSold: bSum.confirmedSeats,
        totalRevenue: bSum.totalRevenue,
        cancelledVolume: bSum.cancelledVolume,
        occupancyRate,
        averageRating: pSum.avgPackageRating ? Math.round(pSum.avgPackageRating * 10) / 10 : 0,
      },
      packageBreakdown: perPackageAgg,
      monthlyRevenue: monthlyRevenueAgg.map((m) => ({
        month: m._id,
        revenue: m.revenue,
        bookings: m.bookings,
        seats: m.seats,
      })),
      recentBookings,
    });
  } catch (err) {
    return next(err);
  }
}
