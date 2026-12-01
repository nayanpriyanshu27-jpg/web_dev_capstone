import mongoose from 'mongoose';
import { Review } from '../models/Review.js';
import { Package } from '../models/Package.js';
import { Booking } from '../models/Booking.js';

async function buildRatingSummary(packageId) {
  const objectId = new mongoose.Types.ObjectId(packageId);
  const [agg, distributionRows] = await Promise.all([
    Review.aggregate([
      { $match: { package: objectId } },
      {
        $group: {
          _id: '$package',
          averageRating: { $avg: '$rating' },
          reviewCount: { $sum: 1 },
        },
      },
    ]),
    Review.aggregate([
      { $match: { package: objectId } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const row of distributionRows) {
    distribution[row._id] = row.count;
  }

  return {
    averageRating: agg[0] ? Math.round(agg[0].averageRating * 10) / 10 : 0,
    reviewCount: agg[0] ? agg[0].reviewCount : 0,
    distribution,
  };
}

export async function getPackageReviews(req, res, next) {
  try {
    const { packageId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(packageId)) {
      return res.status(400).json({ message: 'Invalid package id.' });
    }

    const [reviews, ratingSummary] = await Promise.all([
      Review.find({ package: packageId })
        .populate('user', 'name location')
        .sort({ createdAt: -1 }),
      buildRatingSummary(packageId),
    ]);

    return res.json({ reviews, ratingSummary });
  } catch (err) {
    return next(err);
  }
}

export async function createReview(req, res, next) {
  try {
    const { packageId } = req.params;
    const { rating, title, comment } = req.body;

    if (!mongoose.Types.ObjectId.isValid(packageId)) {
      return res.status(400).json({ message: 'Invalid package id.' });
    }

    const pkg = await Package.findById(packageId);
    if (!pkg) {
      return res.status(404).json({ message: 'Tour package not found.' });
    }

    if (pkg.agency.toString() === req.user._id.toString()) {
      return res.status(403).json({ message: 'Agencies cannot review their own tour packages.' });
    }

    const existingReview = await Review.findOne({ package: packageId, user: req.user._id });
    if (existingReview) {
      return res.status(409).json({
        message: 'You have already reviewed this package. You can edit your existing review.',
      });
    }

    const confirmedBooking = await Booking.findOne({
      package: packageId,
      traveller: req.user._id,
      status: 'confirmed',
    });

    const review = await Review.create({
      package: packageId,
      user: req.user._id,
      booking: confirmedBooking ? confirmedBooking._id : null,
      rating: Number(rating),
      title: (title || '').trim(),
      comment: (comment || '').trim(),
      isVerifiedBooking: Boolean(confirmedBooking),
    });

    await Review.recalculatePackageRating(packageId);
    const [populatedReview, ratingSummary] = await Promise.all([
      Review.findById(review._id).populate('user', 'name location'),
      buildRatingSummary(packageId),
    ]);

    return res.status(201).json({
      review: populatedReview,
      ratingSummary,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateReview(req, res, next) {
  try {
    const { id } = req.params;
    const { rating, title, comment } = req.body;

    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    const isOwner = review.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to edit this review.' });
    }

    if (rating !== undefined) review.rating = Number(rating);
    if (title !== undefined) review.title = title.trim();
    if (comment !== undefined) review.comment = comment.trim();

    await review.save();
    await Review.recalculatePackageRating(review.package);

    const [populatedReview, ratingSummary] = await Promise.all([
      Review.findById(review._id).populate('user', 'name location'),
      buildRatingSummary(review.package),
    ]);

    return res.json({ review: populatedReview, ratingSummary });
  } catch (err) {
    return next(err);
  }
}

export async function deleteReview(req, res, next) {
  try {
    const { id } = req.params;
    const review = await Review.findById(id);
    if (!review) {
      return res.status(404).json({ message: 'Review not found.' });
    }

    const isOwner = review.user.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this review.' });
    }

    const packageId = review.package;
    await Review.findByIdAndDelete(id);
    await Review.recalculatePackageRating(packageId);
    const ratingSummary = await buildRatingSummary(packageId);

    return res.json({ message: 'Review deleted.', ratingSummary });
  } catch (err) {
    return next(err);
  }
}
