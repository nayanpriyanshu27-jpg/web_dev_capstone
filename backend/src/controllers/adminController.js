import { User } from '../models/User.js';
import { Package } from '../models/Package.js';
import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';

export async function getAdminOverview(_req, res, next) {
  try {
    const [usersByRole, pkgStats, bookingStats, topAgencies, recentReviews] = await Promise.all([
      User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
      Package.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
          },
        },
      ]),
      Booking.aggregate([
        {
          $group: {
            _id: '$status',
            count: { $sum: 1 },
            seats: { $sum: '$seats' },
            volume: { $sum: '$totalPrice' },
          },
        },
      ]),
      Booking.aggregate([
        { $match: { status: 'confirmed' } },
        {
          $group: {
            _id: '$agency',
            revenue: { $sum: '$totalPrice' },
            bookings: { $sum: 1 },
            seatsSold: { $sum: '$seats' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'agencyUser',
          },
        },
        { $unwind: '$agencyUser' },
        {
          $project: {
            _id: 1,
            revenue: 1,
            bookings: 1,
            seatsSold: 1,
            name: '$agencyUser.name',
            agencyName: '$agencyUser.agencyName',
            email: '$agencyUser.email',
          },
        },
      ]),
      Review.find({})
        .populate('user', 'name email')
        .populate('package', 'title destination')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const roleMap = { traveller: 0, agency: 0, admin: 0 };
    for (const r of usersByRole) roleMap[r._id] = r.count;

    const statusMap = { published: 0, draft: 0, archived: 0 };
    for (const p of pkgStats) statusMap[p._id] = p.count;

    const confirmedStats = bookingStats.find((b) => b._id === 'confirmed') || {
      count: 0,
      seats: 0,
      volume: 0,
    };
    const cancelledStats = bookingStats.find((b) => b._id === 'cancelled') || {
      count: 0,
      seats: 0,
      volume: 0,
    };

    return res.json({
      overview: {
        users: roleMap,
        totalUsers: roleMap.traveller + roleMap.agency + roleMap.admin,
        packages: statusMap,
        totalPackages: statusMap.published + statusMap.draft + statusMap.archived,
        confirmedBookings: confirmedStats.count,
        cancelledBookings: cancelledStats.count,
        totalSeatsBooked: confirmedStats.seats,
        platformRevenue: confirmedStats.volume,
        totalReviews: await Review.countDocuments(),
      },
      topAgencies,
      recentReviews,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listUsers(req, res, next) {
  try {
    const { role, q } = req.query;
    const filter = {};
    if (role && role !== 'all') filter.role = role;
    if (q) {
      const rx = new RegExp(q.trim(), 'i');
      filter.$or = [{ name: rx }, { email: rx }, { agencyName: rx }];
    }

    const users = await User.find(filter).sort({ createdAt: -1 });
    return res.json({ users });
  } catch (err) {
    return next(err);
  }
}

export async function updateUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { isActive, isVerified } = req.body;

    if (id === req.user._id.toString() && isActive === false) {
      return res.status(400).json({ message: 'You cannot suspend your own admin account.' });
    }

    const updates = {};
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (typeof isVerified === 'boolean') updates.isVerified = isVerified;

    const user = await User.findByIdAndUpdate(id, updates, { new: true });
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

export async function listAllPackagesAdmin(_req, res, next) {
  try {
    const packages = await Package.find({})
      .populate('agency', 'name agencyName email')
      .sort({ createdAt: -1 });
    return res.json({ packages });
  } catch (err) {
    return next(err);
  }
}

export async function updatePackageStatusAdmin(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['published', 'draft', 'archived'].includes(status)) {
      return res.status(400).json({ message: 'Invalid package status.' });
    }

    const pkg = await Package.findByIdAndUpdate(id, { status }, { new: true }).populate(
      'agency',
      'name agencyName email'
    );
    if (!pkg) {
      return res.status(404).json({ message: 'Package not found.' });
    }

    return res.json({ package: pkg });
  } catch (err) {
    return next(err);
  }
}

export async function listAllBookingsAdmin(_req, res, next) {
  try {
    const bookings = await Booking.find({})
      .populate('traveller', 'name email')
      .populate('package', 'title destination startDate')
      .populate('agency', 'name agencyName')
      .sort({ createdAt: -1 });
    return res.json({ bookings });
  } catch (err) {
    return next(err);
  }
}
