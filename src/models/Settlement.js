const mongoose = require('mongoose');
const { fromMinorUnits } = require('../utils/money');

const PAYMENT_METHODS = ['cash', 'upi', 'bank_transfer', 'card', 'other'];

const settlementSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    fromUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    toUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
    },
    method: {
      type: String,
      enum: PAYMENT_METHODS,
      default: 'upi',
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    settledAt: {
      type: Date,
      default: Date.now,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id;
        ret.amount = fromMinorUnits(ret.amountMinor);
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

settlementSchema.index({ group: 1, settledAt: -1 });

module.exports = {
  Settlement: mongoose.model('Settlement', settlementSchema),
  PAYMENT_METHODS,
};
