import mongoose from 'mongoose';

const CropDiagnosisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    crop: {
      type: String,
      required: true,
      trim: true,
    },
    plantPart: {
      type: String,
      default: 'Leaf',
    },
    region: {
      type: String,
      default: 'Punjab',
    },
    cropStage: {
      type: String,
      default: 'Growing / Vegetative',
    },
    spreadPattern: {
      type: String,
      default: 'Few plants / Isolated',
    },
    recentWeather: {
      type: String,
      default: 'Normal / Dry',
    },
    category: {
      type: String,
      enum: ['DISEASE_PEST', 'HEALTHY_CROP', 'ABIOTIC_PHYSICAL_DAMAGE', 'UNCERTAIN_ESCALATION'],
      default: 'DISEASE_PEST',
    },
    diseaseName: {
      type: String,
      required: true,
    },
    scientificName: {
      type: String,
      default: '',
    },
    confidenceScore: {
      type: Number,
      required: true,
    },
    confidenceTier: {
      type: String,
      enum: ['CONFIRMED', 'DIFFERENTIAL', 'ESCALATION'],
      required: true,
    },
    severity: {
      type: String,
      default: 'Moderate',
    },
    visualSymptoms: {
      type: [String],
      default: [],
    },
    immediateChemicalAction: {
      type: [String],
      default: [],
    },
    organicRemedy: {
      type: [String],
      default: [],
    },
    culturalPrevention: {
      type: [String],
      default: [],
    },
    differentials: {
      type: [
        {
          name: String,
          probability: String,
          distinguishingFeature: String,
        },
      ],
      default: [],
    },
    phiWarning: {
      type: Boolean,
      default: false,
    },
    escalationAdvisory: {
      type: String,
      default: null,
    },
    source: {
      type: String,
      default: 'Gemini Multimodal Vision AI',
    },
    imageThumbnail: {
      type: String, // compressed thumbnail or placeholder
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const CropDiagnosis =
  mongoose.models.CropDiagnosis ||
  mongoose.model('CropDiagnosis', CropDiagnosisSchema);

export default CropDiagnosis;
