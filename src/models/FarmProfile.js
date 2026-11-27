import mongoose from 'mongoose';

const FarmProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
    },
    village: {
      type: String,
      trim: true,
      default: '',
    },
    farmArea: {
      type: Number,
      required: [true, 'Farm area is required'],
      min: [0.1, 'Farm area must be at least 0.1'],
      max: [10000, 'Farm area cannot exceed 10000'],
    },
    farmAreaUnit: {
      type: String,
      enum: ['acre', 'hectare'],
      default: 'acre',
      required: true,
    },
    soilType: {
      type: String,
      enum: [
        'Alluvial',
        'Black (Regur)',
        'Red & Yellow',
        'Laterite',
        'Sandy / Desert',
        'Clayey',
        'Loamy',
        'Other',
      ],
      default: 'Alluvial',
      required: true,
    },
    irrigationSource: {
      type: String,
      enum: [
        'Canal',
        'Borewell / Tube well',
        'Rainfed',
        'Drip / Sprinkler',
        'River / Pond',
        'Other',
      ],
      default: 'Borewell / Tube well',
      required: true,
    },
    farmingSeason: {
      type: String,
      enum: [
        'Kharif (Monsoon)',
        'Rabi (Winter)',
        'Zaid (Summer)',
        'Year-round',
      ],
      default: 'Kharif (Monsoon)',
      required: true,
    },
    currentCrops: {
      type: [String],
      default: [],
    },
    preferredLanguage: {
      type: String,
      enum: ['en', 'hi', 'pa'],
      default: 'en',
    },
  },
  {
    timestamps: true,
  }
);

const FarmProfile =
  mongoose.models.FarmProfile ||
  mongoose.model('FarmProfile', FarmProfileSchema);

export default FarmProfile;

