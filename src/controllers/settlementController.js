const asyncHandler = require('../utils/asyncHandler');
const settlementService = require('../services/settlementService');

const getBalances = asyncHandler(async (req, res) => {
  const result = await settlementService.getGroupBalances(req.params.groupId, req.user.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const createSettlement = asyncHandler(async (req, res) => {
  const settlement = await settlementService.createSettlement(
    req.params.groupId,
    req.user.id,
    req.body
  );
  res.status(201).json({
    success: true,
    message: 'Settlement recorded successfully',
    data: { settlement },
  });
});

const listSettlements = asyncHandler(async (req, res) => {
  const settlements = await settlementService.listSettlements(req.params.groupId, req.user.id);
  res.status(200).json({
    success: true,
    data: { settlements },
  });
});

const deleteSettlement = asyncHandler(async (req, res) => {
  await settlementService.deleteSettlement(
    req.params.groupId,
    req.params.settlementId,
    req.user.id
  );
  res.status(200).json({
    success: true,
    message: 'Settlement deleted successfully',
  });
});

module.exports = {
  getBalances,
  createSettlement,
  listSettlements,
  deleteSettlement,
};
