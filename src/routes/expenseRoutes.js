const express = require('express');
const expenseController = require('../controllers/expenseController');
const { validate } = require('../middleware/validate');
const {
  groupIdParamSchema,
  createExpenseSchema,
  updateExpenseSchema,
  expenseIdParamSchema,
  listExpensesQuerySchema,
} = require('../validators/schemas');

const router = express.Router({ mergeParams: true });

router.post('/', validate(createExpenseSchema), expenseController.createExpense);
router.get('/', validate(listExpensesQuerySchema), expenseController.listExpenses);
router.get('/export/csv', validate(groupIdParamSchema), expenseController.exportExpensesCsv);
router.get('/:expenseId', validate(expenseIdParamSchema), expenseController.getExpense);
router.patch('/:expenseId', validate(updateExpenseSchema), expenseController.updateExpense);
router.delete('/:expenseId', validate(expenseIdParamSchema), expenseController.deleteExpense);

module.exports = router;
