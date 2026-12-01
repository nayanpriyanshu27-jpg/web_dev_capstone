import mongoose from 'mongoose';
import { Package } from '../models/Package.js';
import { Booking } from '../models/Booking.js';
import { Review } from '../models/Review.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function listPackages(req, res, next) {
  try {
    const {
      destination,
      q,
      minDuration,
      maxDuration,
      minBudget,
      maxBudget,
      category,
      agencyId,
      onlyAvailable,
      sort = 'rating',
      page = 1,
      limit = 12,
    } = req.query;

    const filter = { status: 'published' };

    const searchTerm = (destination || q || '').trim();
    if (searchTerm) {
      const rx = new RegExp(escapeRegex(searchTerm), 'i');
      filter.$or = [{ destination: rx }, { country: rx }, { title: rx }, { summary: rx }];
    }

    if (minDuration || maxDuration) {
      filter.durationDays = {};
      if (minDuration) filter.durationDays.$gte = Number(minDuration);
      if (maxDuration) filter.durationDays.$lte = Number(maxDuration);
    }

    if (minBudget || maxBudget) {
      filter.price = {};
      if (minBudget) filter.price.$gte = Number(minBudget);
      if (maxBudget) filter.price.$lte = Number(maxBudget);
    }

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (agencyId && mongoose.Types.ObjectId.isValid(agencyId)) {
      filter.agency = new mongoose.Types.ObjectId(agencyId);
    }

    if (onlyAvailable === 'true') {
      filter.$expr = { $lt: ['$seatsBooked', '$seatLimit'] };
    }

    const sortMap = {
      rating: { averageRating: -1, reviewCount: -1, createdAt: -1 },
      price_asc: { price: 1, averageRating: -1 },
      price_desc: { price: -1, averageRating: -1 },
      date_asc: { startDate: 1 },
      duration_asc: { durationDays: 1 },
      newest: { createdAt: -1 },
    };
    const sortSpec = sortMap[sort] || sortMap.rating;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
    const skip = (pageNum - 1) * limitNum;

    const [packages, total, facetsAgg] = await Promise.all([
      Package.find(filter)
        .populate('agency', 'name agencyName location isVerified')
        .sort(sortSpec)
        .skip(skip)
        .limit(limitNum),
      Package.countDocuments(filter),
      Package.aggregate([
        { $match: { status: 'published' } },
        {
          $group: {
            _id: null,
            categories: { $addToSet: '$category' },
            destinations: { $addToSet: '$destination' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
            minDays: { $min: '$durationDays' },
            maxDays: { $max: '$durationDays' },
          },
        },
      ]),
    ]);

    const facets = facetsAgg[0] || {
      categories: [],
      destinations: [],
      minPrice: 0,
      maxPrice: 5000,
      minDays: 1,
      maxDays: 14,
    };

    return res.json({
      packages,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
      facets: {
        categories: facets.categories.sort(),
        destinations: facets.destinations.sort(),
        minPrice: facets.minPrice,
        maxPrice: facets.maxPrice,
        minDays: facets.minDays,
        maxDays: facets.maxDays,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPackageById(req, res, next) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid package id' });
    }

    const pkg = await Package.findById(id).populate(
      'agency',
      'name agencyName agencyDescription location phone isVerified'
    );

    if (!pkg) {
      return res.status(404).json({ message: 'Tour package not found' });
    }

    // Check visibility for unpublished packages
    if (pkg.status !== 'published') {
      const isOwner = req.user && pkg.agency._id.toString() === req.user._id.toString();
      const isAdmin = req.user && req.user.role === 'admin';
      if (!isOwner && !isAdmin) {
        return res.status(404).json({ message: 'Tour package not found' });
      }
    }

    const ratingBreakdownAgg = await Review.aggregate([
      { $match: { package: pkg._id } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
    ]);

    const ratingDistribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const row of ratingBreakdownAgg) {
      ratingDistribution[row._id] = row.count;
    }

    const reviews = await Review.find({ package: pkg._id })
      .populate('user', 'name location')
      .sort({ createdAt: -1 });

    let userBooking = null;
    if (req.user) {
      userBooking = await Booking.findOne({
        package: pkg._id,
        traveller: req.user._id,
        status: 'confirmed',
      }).sort({ createdAt: -1 });
    }

    return res.json({
      package: pkg,
      reviews,
      ratingSummary: {
        averageRating: pkg.averageRating,
        reviewCount: pkg.reviewCount,
        distribution: ratingDistribution,
      },
      userHasBooked: Boolean(userBooking),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAgencyPackages(req, res, next) {
  try {
    const query = req.user.role === 'admin' ? {} : { agency: req.user._id };
    const packages = await Package.find(query)
      .populate('agency', 'name agencyName')
      .sort({ createdAt: -1 });
    return res.json({ packages });
  } catch (err) {
    return next(err);
  }
}

export async function createPackage(req, res, next) {
  try {
    const payload = {
      ...req.body,
      agency: req.user._id,
      seatsBooked: 0,
    };

    if (Array.isArray(payload.itinerary)) {
      payload.itinerary = payload.itinerary.map((item, idx) => ({
        day: Number(item.day) || idx + 1,
        title: item.title,
        description: item.description,
        activities: Array.isArray(item.activities) ? item.activities.filter(Boolean) : [],
        meals: item.meals || 'Breakfast included',
        accommodation: item.accommodation || '',
      }));
    }

    const created = await Package.create(payload);
    const populated = await created.populate('agency', 'name agencyName location isVerified');
    return res.status(201).json({ package: populated });
  } catch (err) {
    return next(err);
  }
}

export async function updatePackage(req, res, next) {
  try {
    const { id } = req.params;
    const pkg = await Package.findById(id);
    if (!pkg) {
      return res.status(404).json({ message: 'Tour package not found' });
    }

    const isOwner = pkg.agency.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this package.' });
    }

    const updatableFields = [
      'title',
      'destination',
      'country',
      'durationDays',
      'price',
      'startDate',
      'endDate',
      'seatLimit',
      'category',
      'summary',
      'description',
      'coverImage',
      'highlights',
      'inclusions',
      'exclusions',
      'itinerary',
      'status',
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        pkg[field] = req.body[field];
      }
    }

    if (Array.isArray(pkg.itinerary)) {
      pkg.itinerary = pkg.itinerary.map((item, idx) => ({
        day: Number(item.day) || idx + 1,
        title: item.title,
        description: item.description,
        activities: Array.isArray(item.activities) ? item.activities.filter(Boolean) : [],
        meals: item.meals || 'Breakfast included',
        accommodation: item.accommodation || '',
      }));
    }

    await pkg.save();
    await pkg.populate('agency', 'name agencyName location isVerified');
    return res.json({ package: pkg });
  } catch (err) {
    return next(err);
  }
}

export async function deletePackage(req, res, next) {
  try {
    const { id } = req.params;
    const pkg = await Package.findById(id);
    if (!pkg) {
      return res.status(404).json({ message: 'Tour package not found' });
    }

    const isOwner = pkg.agency.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this package.' });
    }

    const activeBookings = await Booking.countDocuments({
      package: pkg._id,
      status: 'confirmed',
    });

    if (activeBookings > 0) {
      return res.status(400).json({
        message: `Cannot delete a package with ${activeBookings} active confirmed booking(s). Archive it instead or cancel bookings first.`,
      });
    }

    await Promise.all([
      Review.deleteMany({ package: pkg._id }),
      Booking.deleteMany({ package: pkg._id }),
      Package.findByIdAndDelete(pkg._id),
    ]);

    return res.json({ message: 'Tour package deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}
