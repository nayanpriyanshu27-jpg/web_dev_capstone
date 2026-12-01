import mongoose from 'mongoose';
import { Package } from './Package.js';

const reviewSchema = new mongoose.Schema(
  {
    package: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Package',
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      default: null,
    },
    rating: {
      type: Number,
      required: [true, 'Rating between 1 and 5 is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating cannot exceed 5'],
    },
    title: {
      type: String,
      required: [true, 'Review title is required'],
      trim: true,
      maxlength: [120, 'Title cannot exceed 120 characters'],
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      maxlength: [1500, 'Comment cannot exceed 1500 characters'],
    },
    isVerifiedBooking: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

reviewSchema.index({ package: 1, user: 1 }, { unique: true });

reviewSchema.statics.recalculatePackageRating = async function recalculatePackageRating(packageId) {
  const objectId =
    typeof packageId === 'string' ? new mongoose.Types.ObjectId(packageId) : packageId;

  const stats = await this.aggregate([
    { $match: { package: objectId } },
    {
      $group: {
        _id: '$package',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Package.findByIdAndUpdate(objectId, {
      averageRating: Math.round(stats[0].averageRating * 10) / 10,
      reviewCount: stats[0].reviewCount,
    });
  } else {
    await Package.findByIdAndUpdate(objectId, {
      averageRating: 0,
      reviewCount: 0,
    });
  }

  return stats[0] || { _id: objectId, averageRating: 0, reviewCount: 0 };
};

export const Review = mongoose.model('Review', reviewSchema);
