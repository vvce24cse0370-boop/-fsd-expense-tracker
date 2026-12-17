const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Group Expense Splitter & Trip Budget Manager API',
    version: '1.0.0',
    description:
      'REST API built with Node.js, Express.js, and MongoDB (Mongoose). Supports equal, exact, and percentage splits, trip budget tracking, CSV export, and greedy debt simplification.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'API v1',
    },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  security: [{ BearerAuth: [] }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        security: [],
        summary: 'Health check',
        responses: { 200: { description: 'Server is healthy' } },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        security: [],
        summary: 'Register a new user',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Aarav Sharma' },
                  email: { type: 'string', example: 'aarav@example.com' },
                  password: { type: 'string', example: 'secret123' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Registered with JWT token' } },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        security: [],
        summary: 'Login and get JWT token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'aarav@example.com' },
                  password: { type: 'string', example: 'secret123' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Login successful' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Get authenticated user profile',
        responses: { 200: { description: 'Current user profile' } },
      },
    },
    '/groups': {
      get: {
        tags: ['Groups'],
        summary: 'List groups the current user belongs to',
        responses: { 200: { description: 'List of groups' } },
      },
      post: {
        tags: ['Groups'],
        summary: 'Create a new expense group / trip',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Goa Trip 2026' },
                  description: { type: 'string', example: '4-day semester break trip' },
                  currency: { type: 'string', example: 'INR' },
                  budget: { type: 'number', example: 25000 },
                  memberEmails: {
                    type: 'array',
                    items: { type: 'string' },
                    example: ['priya@example.com'],
                  },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Group created' } },
      },
    },
    '/groups/{groupId}': {
      get: {
        tags: ['Groups'],
        summary: 'Get group details with budget and category breakdown',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Group summary' } },
      },
      patch: {
        tags: ['Groups'],
        summary: 'Update group metadata or budget (admin only)',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Group updated' } },
      },
      delete: {
        tags: ['Groups'],
        summary: 'Delete group and its expenses/settlements (admin only)',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Group deleted' } },
      },
    },
    '/groups/{groupId}/members': {
      post: {
        tags: ['Groups'],
        summary: 'Add a registered user to group by email (admin only)',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email'],
                properties: {
                  email: { type: 'string', example: 'rohan@example.com' },
                  role: { type: 'string', enum: ['admin', 'member'], default: 'member' },
                },
              },
            },
          },
        },
        responses: { 200: { description: 'Member added' } },
      },
    },
    '/groups/{groupId}/members/{userId}': {
      delete: {
        tags: ['Groups'],
        summary: 'Remove a settled member from group',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'userId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Member removed' } },
      },
    },
    '/groups/{groupId}/expenses': {
      get: {
        tags: ['Expenses'],
        summary: 'List group expenses with filters and pagination',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'category', in: 'query', schema: { type: 'string' } },
          { name: 'search', in: 'query', schema: { type: 'string' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 20 } },
        ],
        responses: { 200: { description: 'Paginated expenses' } },
      },
      post: {
        tags: ['Expenses'],
        summary: 'Create an expense (equal, exact, or percentage split)',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'amount'],
                properties: {
                  title: { type: 'string', example: 'Beach Shack Dinner' },
                  category: { type: 'string', example: 'food' },
                  amount: { type: 'number', example: 2400 },
                  splitType: { type: 'string', enum: ['equal', 'exact', 'percentage'] },
                  participantIds: { type: 'array', items: { type: 'string' } },
                  splits: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        user: { type: 'string' },
                        amount: { type: 'number' },
                        percentage: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Expense created' } },
      },
    },
    '/groups/{groupId}/expenses/export/csv': {
      get: {
        tags: ['Expenses'],
        summary: 'Download all group expenses as CSV',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'CSV file' } },
      },
    },
    '/groups/{groupId}/expenses/{expenseId}': {
      get: {
        tags: ['Expenses'],
        summary: 'Get single expense',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'expenseId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Expense details' } },
      },
      patch: {
        tags: ['Expenses'],
        summary: 'Update expense',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'expenseId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Expense updated' } },
      },
      delete: {
        tags: ['Expenses'],
        summary: 'Delete expense',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'expenseId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Expense deleted' } },
      },
    },
    '/groups/{groupId}/balances': {
      get: {
        tags: ['Balances & Settlements'],
        summary: 'Get net balances and simplified settlement plan for the group',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Net balances and simplified transfers' } },
      },
    },
    '/groups/{groupId}/settlements': {
      get: {
        tags: ['Balances & Settlements'],
        summary: 'List recorded settlements in the group',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Settlement history' } },
      },
      post: {
        tags: ['Balances & Settlements'],
        summary: 'Record a settlement payment between two members',
        parameters: [{ name: 'groupId', in: 'path', required: true, schema: { type: 'string' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['toUser', 'amount'],
                properties: {
                  fromUser: { type: 'string' },
                  toUser: { type: 'string' },
                  amount: { type: 'number', example: 800 },
                  method: { type: 'string', enum: ['cash', 'upi', 'bank_transfer', 'card', 'other'] },
                  note: { type: 'string', example: 'GPay settled' },
                },
              },
            },
          },
        },
        responses: { 201: { description: 'Settlement recorded' } },
      },
    },
    '/groups/{groupId}/settlements/{settlementId}': {
      delete: {
        tags: ['Balances & Settlements'],
        summary: 'Delete a settlement record',
        parameters: [
          { name: 'groupId', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'settlementId', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: { 200: { description: 'Settlement deleted' } },
      },
    },
  },
};

module.exports = openapiSpec;
