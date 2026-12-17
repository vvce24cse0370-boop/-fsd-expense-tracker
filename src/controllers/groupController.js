const asyncHandler = require('../utils/asyncHandler');
const groupService = require('../services/groupService');

const createGroup = asyncHandler(async (req, res) => {
  const group = await groupService.createGroup(req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Group created successfully',
    data: { group },
  });
});

const listGroups = asyncHandler(async (req, res) => {
  const groups = await groupService.listUserGroups(req.user.id);
  res.status(200).json({
    success: true,
    data: { groups },
  });
});

const getGroup = asyncHandler(async (req, res) => {
  const result = await groupService.getGroupSummary(req.params.groupId, req.user.id);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const updateGroup = asyncHandler(async (req, res) => {
  const group = await groupService.updateGroup(req.params.groupId, req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Group updated successfully',
    data: { group },
  });
});

const addMember = asyncHandler(async (req, res) => {
  const group = await groupService.addMember(req.params.groupId, req.user.id, req.body);
  res.status(200).json({
    success: true,
    message: 'Member added successfully',
    data: { group },
  });
});

const removeMember = asyncHandler(async (req, res) => {
  const group = await groupService.removeMember(
    req.params.groupId,
    req.user.id,
    req.params.userId
  );
  res.status(200).json({
    success: true,
    message: 'Member removed successfully',
    data: { group },
  });
});

const deleteGroup = asyncHandler(async (req, res) => {
  await groupService.deleteGroup(req.params.groupId, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Group deleted successfully',
  });
});

module.exports = {
  createGroup,
  listGroups,
  getGroup,
  updateGroup,
  addMember,
  removeMember,
  deleteGroup,
};
