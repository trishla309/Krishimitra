import mongoose from 'mongoose';

const MandiPriceSchema = new mongoose.Schema(
  {
    state: {
      type: String,
      required: [true, 'State name is required'],
      trim: true,
      index: true,
    },
    district: {
      type: String,
      required: [true, 'District name is required'],
      trim: true,
      index: true,
    },
    market: {
      type: String,
      required: [true, 'Mandi/Market name is required'],
      trim: true,
      index: true,
    },
    commodity: {
      type: String,
      required: [true, 'Commodity/Crop name is required'],
      trim: true,
      index: true,
    },
    variety: {
      type: String,
      trim: true,
      default: 'Normal',
    },
    grade: {
      type: String,
      trim: true,
      default: 'FAQ',
    },
    arrivalDate: {
      type: Date,
      required: [true, 'Arrival date is required'],
      index: true,
    },
    minPrice: {
      type: Number,
      default: null,
      min: [0, 'Minimum price cannot be negative'],
    },
    maxPrice: {
      type: Number,
      default: null,
      min: [0, 'Maximum price cannot be negative'],
    },
    modalPrice: {
      type: Number,
      required: [true, 'Modal price is required'],
      min: [0, 'Modal price cannot be negative'],
    },
    priceUnit: {
      type: String,
      trim: true,
      default: '₹/Quintal',
    },
    arrivalQuantity: {
      type: Number,
      default: null,
      min: [0, 'Arrival quantity cannot be negative'],
    },
    arrivalUnit: {
      type: String,
      trim: true,
      default: 'Tonnes',
    },
    dataSource: {
      type: String,
      trim: true,
      default: 'AGMARKNET / data.gov.in',
    },
    retrievedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate market records for the exact same commodity, variety, and date
MandiPriceSchema.index(
  { state: 1, district: 1, market: 1, commodity: 1, variety: 1, arrivalDate: 1 },
  { unique: true }
);

// Compound indexes for optimal search and filtering performance
MandiPriceSchema.index({ commodity: 1, state: 1, district: 1, market: 1, arrivalDate: -1 });
MandiPriceSchema.index({ commodity: 1, state: 1, district: 1, arrivalDate: -1 });
MandiPriceSchema.index({ state: 1, district: 1, market: 1 });
MandiPriceSchema.index({ arrivalDate: -1 });

export default mongoose.models.MandiPrice || mongoose.model('MandiPrice', MandiPriceSchema);

