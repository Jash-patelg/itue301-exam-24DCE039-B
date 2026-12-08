const mongoose = require('mongoose');

const hubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Hub name is required.'],
      trim: true
    },
    city: {
      type: String,
      required: [true, 'City is required.'],
      trim: true
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required.'],
      trim: true,
      match: [/^\d{6}$/, 'Pincode must be exactly 6 digits.']
    },
    isOperational: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true,
    collection: 'Hub'
  }
);

module.exports = mongoose.model('Hub', hubSchema, 'Hub');
