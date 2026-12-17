const Group = require('../models/Group');
const { Expense } = require('../models/Expense');
const { Settlement } = require('../models/Settlement');
const ApiError = require('../utils/ApiError');
const { toMinorUnits, fromMinorUnits } = require('../utils/money');
const { computeNetBalances, simplifyDebts } = require('../utils/simplifyDebts');
const { requireGroupMembership } = require('./groupService');

async function getGroupBalances(groupId, actorId) {
  await requireGroupMembership(groupId, actorId);

  const [group, expenses, settlements] = await Promise.all([
    Group.findById(groupId).populate('members.user', 'name email'),
    Expense.find({ group: groupId }).select('paidBy amountMinor splits'),
    Settlement.find({ group: groupId }).select('fromUser toUser amountMinor'),
  ]);

  const userMap = new Map();
  const memberIds = [];
  for (const m of group.members) {
    const uid = String(m.user._id || m.user);
    memberIds.push(uid);
    userMap.set(uid, {
      id: uid,
      name: m.user.name || 'Unknown',
      email: m.user.email || '',
    });
  }

  const netBalances = computeNetBalances(memberIds, expenses, settlements);
  const simplifiedRaw = simplifyDebts(netBalances);

  const memberBalances = memberIds.map((uid) => {
    const netMinor = netBalances.get(uid) || 0;
    let status = 'settled';
    if (netMinor > 0) status = 'owed';
    if (netMinor < 0) status = 'owes';

    return {
      user: userMap.get(uid),
      netMinor,
      net: fromMinorUnits(netMinor),
      status,
    };
  });

  const simplifiedTransactions = simplifiedRaw.map((t) => ({
    from: userMap.get(t.from) || { id: t.from },
    to: userMap.get(t.to) || { id: t.to },
    amountMinor: t.amountMinor,
    amount: t.amount,
  }));

  return {
    currency: group.currency,
    memberBalances,
    simplifiedTransactions,
  };
}

async function createSettlement(groupId, actorId, payload) {
  const { group } = await requireGroupMembership(groupId, actorId);

  const fromUser = payload.fromUser || actorId;
  const toUser = payload.toUser;

  if (String(fromUser) === String(toUser)) {
    throw new ApiError(400, 'Payer and recipient cannot be the same user');
  }

  const memberSet = new Set(group.members.map((m) => String(m.user)));
  if (!memberSet.has(String(fromUser)) || !memberSet.has(String(toUser))) {
    throw new ApiError(400, 'Both payer and recipient must be members of this group');
  }

  const amountMinor = toMinorUnits(payload.amount);
  const settlement = await Settlement.create({
    group: groupId,
    fromUser,
    toUser,
    amountMinor,
    method: payload.method || 'upi',
    note: payload.note || '',
    settledAt: payload.settledAt || new Date(),
    createdBy: actorId,
  });

  return settlement.populate([
    { path: 'fromUser', select: 'name email' },
    { path: 'toUser', select: 'name email' },
  ]);
}

async function listSettlements(groupId, actorId) {
  await requireGroupMembership(groupId, actorId);

  return Settlement.find({ group: groupId })
    .populate('fromUser', 'name email')
    .populate('toUser', 'name email')
    .sort({ settledAt: -1, createdAt: -1 });
}

async function deleteSettlement(groupId, settlementId, actorId) {
  const { member } = await requireGroupMembership(groupId, actorId);

  const settlement = await Settlement.findOne({ _id: settlementId, group: groupId });
  if (!settlement) {
    throw new ApiError(404, 'Settlement not found');
  }

  const isAdmin = member.role === 'admin';
  const isCreator = String(settlement.createdBy) === String(actorId);
  const isPayer = String(settlement.fromUser) === String(actorId);

  if (!isAdmin && !isCreator && !isPayer) {
    throw new ApiError(403, 'You do not have permission to delete this settlement');
  }

  await settlement.deleteOne();
}

module.exports = {
  getGroupBalances,
  createSettlement,
  listSettlements,
  deleteSettlement,
};
