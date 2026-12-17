const { Expense } = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const { toMinorUnits, computeSplits } = require('../utils/money');
const { expensesToCsv } = require('../utils/csvExport');
const { requireGroupMembership } = require('./groupService');

function ensureUsersInGroup(group, userIds) {
  const memberSet = new Set(group.members.map((m) => String(m.user)));
  for (const uid of userIds) {
    if (!memberSet.has(String(uid))) {
      throw new ApiError(400, `User ${uid} is not a member of this group`);
    }
  }
}

function resolveExpenseSplits({ group, amountMinor, splitType, participantIds, splits }) {
  const allMemberIds = group.members.map((m) => String(m.user));
  const resolvedParticipants =
    splitType === 'equal'
      ? participantIds && participantIds.length > 0
        ? participantIds
        : allMemberIds
      : (splits || []).map((s) => s.user);

  ensureUsersInGroup(group, resolvedParticipants);

  return computeSplits({
    totalMinor: amountMinor,
    splitType,
    participantIds: resolvedParticipants,
    splits,
  });
}

async function createExpense(groupId, actorId, payload) {
  const { group } = await requireGroupMembership(groupId, actorId);

  const paidBy = payload.paidBy || actorId;
  ensureUsersInGroup(group, [paidBy]);

  const amountMinor = toMinorUnits(payload.amount);
  const splitType = payload.splitType || 'equal';
  const computedSplits = resolveExpenseSplits({
    group,
    amountMinor,
    splitType,
    participantIds: payload.participantIds,
    splits: payload.splits,
  });

  const expense = await Expense.create({
    group: groupId,
    title: payload.title,
    category: payload.category || 'other',
    amountMinor,
    currency: group.currency,
    paidBy,
    splitType,
    splits: computedSplits,
    notes: payload.notes || '',
    expenseDate: payload.expenseDate || new Date(),
    createdBy: actorId,
  });

  return expense.populate([
    { path: 'paidBy', select: 'name email' },
    { path: 'splits.user', select: 'name email' },
  ]);
}

async function listExpenses(groupId, actorId, query) {
  await requireGroupMembership(groupId, actorId);

  const filter = { group: groupId };
  if (query.category) filter.category = query.category;
  if (query.paidBy) filter.paidBy = query.paidBy;
  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filter.title = { $regex: escaped, $options: 'i' };
  }

  const page = query.page || 1;
  const limit = query.limit || 20;
  const skip = (page - 1) * limit;

  const [expenses, total] = await Promise.all([
    Expense.find(filter)
      .populate('paidBy', 'name email')
      .populate('splits.user', 'name email')
      .sort({ expenseDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Expense.countDocuments(filter),
  ]);

  return {
    expenses,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

async function getExpenseById(groupId, expenseId, actorId) {
  await requireGroupMembership(groupId, actorId);

  const expense = await Expense.findOne({ _id: expenseId, group: groupId })
    .populate('paidBy', 'name email')
    .populate('splits.user', 'name email');

  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }
  return expense;
}

function assertCanModifyExpense(expense, actorId, member) {
  const isAdmin = member.role === 'admin';
  const isCreator = String(expense.createdBy) === String(actorId);
  const isPayer = String(expense.paidBy) === String(actorId);

  if (!isAdmin && !isCreator && !isPayer) {
    throw new ApiError(403, 'You do not have permission to modify this expense');
  }
}

async function updateExpense(groupId, expenseId, actorId, updates) {
  const { group, member } = await requireGroupMembership(groupId, actorId);

  const expense = await Expense.findOne({ _id: expenseId, group: groupId });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  assertCanModifyExpense(expense, actorId, member);

  if (updates.title !== undefined) expense.title = updates.title;
  if (updates.category !== undefined) expense.category = updates.category;
  if (updates.notes !== undefined) expense.notes = updates.notes;
  if (updates.expenseDate !== undefined) expense.expenseDate = updates.expenseDate;
  if (updates.paidBy !== undefined) {
    ensureUsersInGroup(group, [updates.paidBy]);
    expense.paidBy = updates.paidBy;
  }

  const amountMinor =
    updates.amount !== undefined ? toMinorUnits(updates.amount) : expense.amountMinor;
  const splitType = updates.splitType !== undefined ? updates.splitType : expense.splitType;

  const needsSplitRecompute =
    updates.amount !== undefined ||
    updates.splitType !== undefined ||
    updates.participantIds !== undefined ||
    updates.splits !== undefined;

  if (needsSplitRecompute) {
    const fallbackParticipants = expense.splits.map((s) => String(s.user));
    expense.amountMinor = amountMinor;
    expense.splitType = splitType;
    expense.splits = resolveExpenseSplits({
      group,
      amountMinor,
      splitType,
      participantIds: updates.participantIds || fallbackParticipants,
      splits: updates.splits,
    });
  }

  await expense.save();
  return expense.populate([
    { path: 'paidBy', select: 'name email' },
    { path: 'splits.user', select: 'name email' },
  ]);
}

async function deleteExpense(groupId, expenseId, actorId) {
  const { member } = await requireGroupMembership(groupId, actorId);

  const expense = await Expense.findOne({ _id: expenseId, group: groupId });
  if (!expense) {
    throw new ApiError(404, 'Expense not found');
  }

  assertCanModifyExpense(expense, actorId, member);
  await expense.deleteOne();
}

async function exportGroupExpensesCsv(groupId, actorId) {
  await requireGroupMembership(groupId, actorId);
  const expenses = await Expense.find({ group: groupId })
    .populate('paidBy', 'name email')
    .populate('splits.user', 'name email')
    .sort({ expenseDate: -1, createdAt: -1 });

  return expensesToCsv(expenses);
}

module.exports = {
  createExpense,
  listExpenses,
  getExpenseById,
  updateExpense,
  deleteExpense,
  exportGroupExpensesCsv,
};
