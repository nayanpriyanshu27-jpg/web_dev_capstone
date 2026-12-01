import mongoose from 'mongoose';

const itineraryDaySchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: true,
      min: 1,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    activities: {
      type: [String],
      default: [],
    },
    meals: {
      type: String,
      trim: true,
      default: 'Breakfast included',
    },
    accommodation: {
      type: String,
      trim: true,
      default: '',
    },
  },
  { _id: false }
);

const packageSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
      index: true,
    },
    country: {
      type: String,
      required: [true, 'Country or region is required'],
      trim: true,
      index: true,
    },
    durationDays: {
      type: Number,
      required: [true, 'Duration in days is required'],
      min: [1, 'Duration must be at least 1 day'],
      max: [90, 'Duration cannot exceed 90 days'],
      index: true,
    },
    price: {
      type: Number,
      required: [true, 'Price per person is required'],
      min: [1, 'Price must be positive'],
      index: true,
    },
    startDate: {
      type: Date,
      required: [true, 'Departure start date is required'],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, 'Return end date is required'],
    },
    seatLimit: {
      type: Number,
      required: [true, 'Seat limit is required'],
      min: [1, 'Seat limit must be at least 1'],
      max: [500, 'Seat limit cannot exceed 500'],
    },
    seatsBooked: {
      type: Number,
      default: 0,
      min: [0, 'Booked seats cannot be negative'],
    },
    category: {
      type: String,
      enum: [
        'Adventure',
        'Cultural',
        'Beach & Island',
        'Mountain & Trek',
        'Wildlife',
        'Luxury',
        'City Escape',
      ],
      default: 'Adventure',
      index: true,
    },
    summary: {
      type: String,
      required: [true, 'Short summary is required'],
      trim: true,
      maxlength: [320, 'Summary cannot exceed 320 characters'],
    },
    description: {
      type: String,
      required: [true, 'Detailed description is required'],
      trim: true,
    },
    coverImage: {
      type: String,
      trim: true,
      default:
        'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=1200&q=80',
    },
    highlights: {
      type: [String],
      default: [],
    },
    inclusions: {
      type: [String],
      default: [],
    },
    exclusions: {
      type: [String],
      default: [],
    },
    itinerary: {
      type: [itineraryDaySchema],
      validate: {
        validator(val) {
          return Array.isArray(val) && val.length > 0;
        },
        message: 'At least one itinerary day is required',
      },
    },
    agency: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['published', 'draft', 'archived'],
      default: 'published',
      index: true,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

packageSchema.virtual('availableSeats').get(function getAvailableSeats() {
  return Math.max(0, this.seatLimit - this.seatsBooked);
});

packageSchema.pre('validate', function validateDates(next) {
  if (this.startDate && this.endDate && this.endDate < this.startDate) {
    this.invalidate('endDate', 'End date must be on or after start date');
  }
  if (this.seatsBooked > this.seatLimit) {
    this.invalidate('seatLimit', 'Seat limit cannot be less than already booked seats');
  }
  next();
});

packageSchema.index({ title: 'text', destination: 'text', country: 'text', summary: 'text' });

export const Package = mongoose.model('Package', packageSchema);
