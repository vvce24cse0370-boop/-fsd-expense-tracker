const Group = require('../models/Group');
const User = require('../models/User');
const { Expense } = require('../models/Expense');
const { Settlement } = require('../models/Settlement');
const ApiError = require('../utils/ApiError');
const { fromMinorUnits, toMinorUnits } = require('../utils/money');
const { computeNetBalances } = require('../utils/simplifyDebts');

async function requireGroupMembership(groupId, userId, { requireAdmin = false } = {}) {
  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found');
  }

  const member = group.members.find((m) => String(m.user) === String(userId));
  if (!member) {
    throw new ApiError(403, 'You are not a member of this group');
  }

  if (requireAdmin && member.role !== 'admin') {
    throw new ApiError(403, 'Only group admins can perform this action');
  }

  return { group, member };
}

function parseBudgetMinor(budget) {
  if (budget === undefined || budget === null) return null;
  if (budget === 0) return 0;
  return toMinorUnits(budget);
}

async function createGroup(creatorId, { name, description, currency, budget, memberEmails = [] }) {
  const uniqueEmails = [...new Set(memberEmails.map((e) => e.toLowerCase()))];
  const members = [{ user: creatorId, role: 'admin' }];

  if (uniqueEmails.length > 0) {
    const users = await User.find({ email: { $in: uniqueEmails } });
    const foundByEmail = new Map(users.map((u) => [u.email, u]));
    const missing = uniqueEmails.filter((email) => !foundByEmail.has(email));

    if (missing.length > 0) {
      throw new ApiError(400, `Unregistered member email(s): ${missing.join(', ')}`);
    }

    for (const u of users) {
      if (String(u._id) !== String(creatorId)) {
        members.push({ user: u._id, role: 'member' });
      }
    }
  }

  const group = await Group.create({
    name,
    description,
    currency,
    budgetMinor: parseBudgetMinor(budget),
    createdBy: creatorId,
    members,
  });

  return group.populate('members.user', 'name email');
}

async function listUserGroups(userId) {
  return Group.find({ 'members.user': userId })
    .populate('members.user', 'name email')
    .sort({ updatedAt: -1 });
}

async function getGroupSummary(groupId, userId) {
  await requireGroupMembership(groupId, userId);

  const [group, expenses] = await Promise.all([
    Group.findById(groupId).populate('members.user', 'name email'),
    Expense.find({ group: groupId }).select('amountMinor category'),
  ]);

  const totalSpentMinor = expenses.reduce((sum, e) => sum + e.amountMinor, 0);
  const categoryTotalsMinor = {};
  for (const exp of expenses) {
    categoryTotalsMinor[exp.category] = (categoryTotalsMinor[exp.category] || 0) + exp.amountMinor;
  }

  const categoryBreakdown = Object.entries(categoryTotalsMinor).map(([category, minor]) => ({
    category,
    amountMinor: minor,
    amount: fromMinorUnits(minor),
  }));

  const hasBudget = group.budgetMinor !== null && group.budgetMinor !== undefined;
  const remainingBudgetMinor = hasBudget ? group.budgetMinor - totalSpentMinor : null;
  const budgetUtilizationPercent =
    hasBudget && group.budgetMinor > 0
      ? Number(((totalSpentMinor / group.budgetMinor) * 100).toFixed(2))
      : null;

  return {
    group,
    summary: {
      expenseCount: expenses.length,
      totalSpentMinor,
      totalSpent: fromMinorUnits(totalSpentMinor),
      budgetMinor: group.budgetMinor,
      budget: hasBudget ? fromMinorUnits(group.budgetMinor) : null,
      remainingBudgetMinor,
      remainingBudget: remainingBudgetMinor !== null ? fromMinorUnits(remainingBudgetMinor) : null,
      isOverBudget: hasBudget ? totalSpentMinor > group.budgetMinor : false,
      budgetUtilizationPercent,
      categoryBreakdown,
    },
  };
}

async function updateGroup(groupId, userId, updates) {
  const { group } = await requireGroupMembership(groupId, userId, { requireAdmin: true });

  if (updates.name !== undefined) group.name = updates.name;
  if (updates.description !== undefined) group.description = updates.description;
  if (updates.currency !== undefined) group.currency = updates.currency;
  if (updates.budget !== undefined) group.budgetMinor = parseBudgetMinor(updates.budget);

  await group.save();
  return group.populate('members.user', 'name email');
}

async function addMember(groupId, actorId, { email, role }) {
  const { group } = await requireGroupMembership(groupId, actorId, { requireAdmin: true });

  const targetUser = await User.findOne({ email });
  if (!targetUser) {
    throw new ApiError(404, `No user found with email ${email}`);
  }

  const alreadyMember = group.members.some((m) => String(m.user) === String(targetUser._id));
  if (alreadyMember) {
    throw new ApiError(409, 'User is already a member of this group');
  }

  group.members.push({ user: targetUser._id, role });
  await group.save();
  return group.populate('members.user', 'name email');
}

async function removeMember(groupId, actorId, targetUserId) {
  const { group, member: actorMember } = await requireGroupMembership(groupId, actorId);
  const isSelf = String(actorId) === String(targetUserId);

  if (!isSelf && actorMember.role !== 'admin') {
    throw new ApiError(403, 'Only group admins can remove other members');
  }

  const targetMember = group.members.find((m) => String(m.user) === String(targetUserId));
  if (!targetMember) {
    throw new ApiError(404, 'Target user is not a member of this group');
  }

  const adminCount = group.members.filter((m) => m.role === 'admin').length;
  if (targetMember.role === 'admin' && adminCount <= 1 && group.members.length > 1) {
    throw new ApiError(400, 'Cannot remove the only admin while other members remain');
  }

  const [expenses, settlements] = await Promise.all([
    Expense.find({ group: groupId }).select('paidBy amountMinor splits'),
    Settlement.find({ group: groupId }).select('fromUser toUser amountMinor'),
  ]);

  const memberIds = group.members.map((m) => String(m.user));
  const balances = computeNetBalances(memberIds, expenses, settlements);
  const targetBalance = balances.get(String(targetUserId)) || 0;

  if (targetBalance !== 0) {
    throw new ApiError(
      400,
      `Cannot remove member with unsettled balance (${fromMinorUnits(targetBalance)})`
    );
  }

  group.members = group.members.filter((m) => String(m.user) !== String(targetUserId));
  await group.save();
  return group.populate('members.user', 'name email');
}

async function deleteGroup(groupId, actorId) {
  await requireGroupMembership(groupId, actorId, { requireAdmin: true });
  await Promise.all([
    Expense.deleteMany({ group: groupId }),
    Settlement.deleteMany({ group: groupId }),
    Group.findByIdAndDelete(groupId),
  ]);
}

module.exports = {
  requireGroupMembership,
  createGroup,
  listUserGroups,
  getGroupSummary,
  updateGroup,
  addMember,
  removeMember,
  deleteGroup,
};
