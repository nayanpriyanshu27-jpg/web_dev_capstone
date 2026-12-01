import { User } from '../models/User.js';
import { Booking } from '../models/Booking.js';
import { Package } from '../models/Package.js';
import { signToken } from '../middleware/authMiddleware.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, role, agencyName, agencyDescription, phone, location } =
      req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: 'Name, email, and password are required.' });
    }

    const normalizedRole = role === 'agency' ? 'agency' : 'traveller';
    if (normalizedRole === 'agency' && !agencyName?.trim()) {
      return res.status(400).json({ message: 'Agency name is required for agency accounts.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      role: normalizedRole,
      agencyName: normalizedRole === 'agency' ? agencyName.trim() : '',
      agencyDescription: normalizedRole === 'agency' ? (agencyDescription || '').trim() : '',
      phone: (phone || '').trim(),
      location: (location || '').trim(),
      isVerified: true,
    });

    const token = signToken(user);
    return res.status(201).json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: 'This account has been suspended.' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const token = signToken(user);
    return res.json({
      token,
      user: user.toJSON(),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    const user = req.user;
    let stats = {};

    if (user.role === 'traveller') {
      const [confirmedBookings, cancelledBookings] = await Promise.all([
        Booking.countDocuments({ traveller: user._id, status: 'confirmed' }),
        Booking.countDocuments({ traveller: user._id, status: 'cancelled' }),
      ]);
      stats = { confirmedBookings, cancelledBookings };
    } else if (user.role === 'agency') {
      const [publishedPackages, totalBookings] = await Promise.all([
        Package.countDocuments({ agency: user._id, status: 'published' }),
        Booking.countDocuments({ agency: user._id, status: 'confirmed' }),
      ]);
      stats = { publishedPackages, totalBookings };
    }

    return res.json({ user, stats });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const allowed = ['name', 'phone', 'location', 'agencyName', 'agencyDescription'];
    const updates = {};
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        updates[key] = typeof req.body[key] === 'string' ? req.body[key].trim() : req.body[key];
      }
    }

    if (req.user.role !== 'agency') {
      delete updates.agencyName;
      delete updates.agencyDescription;
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    return res.json({ user: updated });
  } catch (err) {
    return next(err);
  }
}

export function getDemoAccounts(_req, res) {
  res.json({
    accounts: [
      {
        label: 'Traveller Demo',
        name: 'Maya Lin',
        email: 'traveller@travelmate.com',
        password: 'password123',
        role: 'traveller',
      },
      {
        label: 'Agency Demo (Horizon Expeditions)',
        name: 'Elena Rostova',
        email: 'agency@travelmate.com',
        password: 'password123',
        role: 'agency',
      },
      {
        label: 'Agency Demo (Sakura Trails Co.)',
        name: 'Kenji Takahashi',
        email: 'kyoto@travelmate.com',
        password: 'password123',
        role: 'agency',
      },
      {
        label: 'Admin Demo',
        name: 'Aarav Mehta',
        email: 'admin@travelmate.com',
        password: 'password123',
        role: 'admin',
      },
    ],
  });
}
