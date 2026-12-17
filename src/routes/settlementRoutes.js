const express = require('express');
const settlementController = require('../controllers/settlementController');
const { validate } = require('../middleware/validate');
const {
  groupIdParamSchema,
  createSettlementSchema,
  settlementIdParamSchema,
} = require('../validators/schemas');

const router = express.Router({ mergeParams: true });

router.get('/balances', validate(groupIdParamSchema), settlementController.getBalances);
router.post('/settlements', validate(createSettlementSchema), settlementController.createSettlement);
router.get('/settlements', validate(groupIdParamSchema), settlementController.listSettlements);
router.delete(
  '/settlements/:settlementId',
  validate(settlementIdParamSchema),
  settlementController.deleteSettlement
);

module.exports = router;
