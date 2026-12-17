const asyncHandler = require('../utils/asyncHandler');
const expenseService = require('../services/expenseService');

const createExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.createExpense(req.params.groupId, req.user.id, req.body);
  res.status(201).json({
    success: true,
    message: 'Expense recorded successfully',
    data: { expense },
  });
});

const listExpenses = asyncHandler(async (req, res) => {
  const result = await expenseService.listExpenses(req.params.groupId, req.user.id, req.query);
  res.status(200).json({
    success: true,
    data: result,
  });
});

const getExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.getExpenseById(
    req.params.groupId,
    req.params.expenseId,
    req.user.id
  );
  res.status(200).json({
    success: true,
    data: { expense },
  });
});

const updateExpense = asyncHandler(async (req, res) => {
  const expense = await expenseService.updateExpense(
    req.params.groupId,
    req.params.expenseId,
    req.user.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Expense updated successfully',
    data: { expense },
  });
});

const deleteExpense = asyncHandler(async (req, res) => {
  await expenseService.deleteExpense(req.params.groupId, req.params.expenseId, req.user.id);
  res.status(200).json({
    success: true,
    message: 'Expense deleted successfully',
  });
});

const exportExpensesCsv = asyncHandler(async (req, res) => {
  const csv = await expenseService.exportGroupExpensesCsv(req.params.groupId, req.user.id);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="group-${req.params.groupId}-expenses.csv"`
  );
  res.status(200).send(csv);
});

module.exports = {
  createExpense,
  listExpenses,
  getExpense,
  updateExpense,
  deleteExpense,
  exportExpensesCsv,
};
