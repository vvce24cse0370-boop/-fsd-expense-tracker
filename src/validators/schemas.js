const { z } = require('zod');
const { EXPENSE_CATEGORIES } = require('../models/Expense');
const { PAYMENT_METHODS } = require('../models/Settlement');

const objectIdSchema = z
  .string()
  .regex(/^[a-fA-F0-9]{24}$/, 'Must be a valid 24-character MongoDB ObjectId');

const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(6).max(100),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1),
  }),
};

const groupIdParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
  }),
};

const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(100),
    description: z.string().trim().max(400).optional().default(''),
    currency: z.string().trim().length(3).toUpperCase().optional().default('INR'),
    budget: z.number().nonnegative().nullable().optional(),
    memberEmails: z.array(z.string().trim().email().toLowerCase()).optional().default([]),
  }),
};

const updateGroupSchema = {
  params: z.object({ groupId: objectIdSchema }),
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      description: z.string().trim().max(400).optional(),
      currency: z.string().trim().length(3).toUpperCase().optional(),
      budget: z.number().nonnegative().nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};

const addMemberSchema = {
  params: z.object({ groupId: objectIdSchema }),
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    role: z.enum(['admin', 'member']).optional().default('member'),
  }),
};

const removeMemberSchema = {
  params: z.object({
    groupId: objectIdSchema,
    userId: objectIdSchema,
  }),
};

const splitItemSchema = z.object({
  user: objectIdSchema,
  amount: z.number().nonnegative().optional(),
  percentage: z.number().nonnegative().max(100).optional(),
});

const createExpenseSchema = {
  params: z.object({ groupId: objectIdSchema }),
  body: z.object({
    title: z.string().trim().min(1).max(140),
    category: z.enum(EXPENSE_CATEGORIES).optional().default('other'),
    amount: z.number().positive(),
    paidBy: objectIdSchema.optional(),
    splitType: z.enum(['equal', 'exact', 'percentage']).optional().default('equal'),
    participantIds: z.array(objectIdSchema).optional(),
    splits: z.array(splitItemSchema).optional(),
    notes: z.string().trim().max(500).optional().default(''),
    expenseDate: z.coerce.date().optional(),
  }),
};

const updateExpenseSchema = {
  params: z.object({
    groupId: objectIdSchema,
    expenseId: objectIdSchema,
  }),
  body: z
    .object({
      title: z.string().trim().min(1).max(140).optional(),
      category: z.enum(EXPENSE_CATEGORIES).optional(),
      amount: z.number().positive().optional(),
      paidBy: objectIdSchema.optional(),
      splitType: z.enum(['equal', 'exact', 'percentage']).optional(),
      participantIds: z.array(objectIdSchema).optional(),
      splits: z.array(splitItemSchema).optional(),
      notes: z.string().trim().max(500).optional(),
      expenseDate: z.coerce.date().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided to update',
    }),
};

const expenseIdParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
    expenseId: objectIdSchema,
  }),
};

const listExpensesQuerySchema = {
  params: z.object({ groupId: objectIdSchema }),
  query: z.object({
    category: z.enum(EXPENSE_CATEGORIES).optional(),
    paidBy: objectIdSchema.optional(),
    search: z.string().trim().max(100).optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  }),
};

const createSettlementSchema = {
  params: z.object({ groupId: objectIdSchema }),
  body: z.object({
    fromUser: objectIdSchema.optional(),
    toUser: objectIdSchema,
    amount: z.number().positive(),
    method: z.enum(PAYMENT_METHODS).optional().default('upi'),
    note: z.string().trim().max(300).optional().default(''),
    settledAt: z.coerce.date().optional(),
  }),
};

const settlementIdParamSchema = {
  params: z.object({
    groupId: objectIdSchema,
    settlementId: objectIdSchema,
  }),
};

module.exports = {
  registerSchema,
  loginSchema,
  groupIdParamSchema,
  createGroupSchema,
  updateGroupSchema,
  addMemberSchema,
  removeMemberSchema,
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdParamSchema,
  listExpensesQuerySchema,
  createSettlementSchema,
  settlementIdParamSchema,
};
