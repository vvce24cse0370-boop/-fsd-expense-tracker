const express = require('express');
const groupController = require('../controllers/groupController');
const expenseRoutes = require('./expenseRoutes');
const settlementRoutes = require('./settlementRoutes');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const {
  groupIdParamSchema,
  createGroupSchema,
  updateGroupSchema,
  addMemberSchema,
  removeMemberSchema,
} = require('../validators/schemas');

const router = express.Router();

router.use(authenticate);

router.post('/', validate(createGroupSchema), groupController.createGroup);
router.get('/', groupController.listGroups);
router.get('/:groupId', validate(groupIdParamSchema), groupController.getGroup);
router.patch('/:groupId', validate(updateGroupSchema), groupController.updateGroup);
router.delete('/:groupId', validate(groupIdParamSchema), groupController.deleteGroup);

router.post('/:groupId/members', validate(addMemberSchema), groupController.addMember);
router.delete('/:groupId/members/:userId', validate(removeMemberSchema), groupController.removeMember);

router.use('/:groupId/expenses', expenseRoutes);
router.use('/:groupId', settlementRoutes);

module.exports = router;
