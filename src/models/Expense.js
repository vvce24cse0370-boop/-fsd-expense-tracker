const mongoose = require('mongoose');
const { fromMinorUnits } = require('../utils/money');

const EXPENSE_CATEGORIES = [
  'food',
  'travel',
  'stay',
  'tickets',
  'shopping',
  'utilities',
  'other',
];

const splitSubSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const expenseSchema = new mongoose.Schema(
  {
    group: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Group',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 140,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'other',
    },
    amountMinor: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'INR',
    },
    paidBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    splitType: {
      type: String,
      enum: ['equal', 'exact', 'percentage'],
      default: 'equal',
    },
    splits: {
      type: [splitSubSchema],
      required: true,
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: 'At least one split participant is required',
      },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    expenseDate: {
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
        ret.splits = (ret.splits || []).map((s) => ({
          user: s.user,
          amountMinor: s.amountMinor,
          amount: fromMinorUnits(s.amountMinor),
        }));
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

expenseSchema.index({ group: 1, expenseDate: -1 });

module.exports = {
  Expense: mongoose.model('Expense', expenseSchema),
  EXPENSE_CATEGORIES,
};
