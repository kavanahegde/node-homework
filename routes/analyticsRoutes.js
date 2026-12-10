const express = require('express');
const analyticsController = require('../controllers/analyticsController');
const router = express.Router();

/**
 * @swagger
 * /api/analytics/users/{id}:
 *   get:
 *     summary: Get analytics for a specific user
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *         description: User ID
 *     responses:
 *       200:
 *         description: User task statistics, recent tasks, and weekly progress
 *       400:
 *         description: Invalid user ID
 *       404:
 *         description: User not found
 */

/**
 * @swagger
 * /api/analytics/users:
 *   get:
 *     summary: Get users with task statistics
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Number of users per page
 *     responses:
 *       200:
 *         description: Users with task statistics and pagination details
 *       400:
 *         description: Invalid pagination parameters
 */

/**
 * @swagger
 * /api/analytics/tasks/search:
 *   get:
 *     summary: Search tasks by title or user name
 *     tags: [Analytics]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           minLength: 2
 *         description: Search term (at least 2 characters)
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 20
 *         description: Maximum number of results
 *     responses:
 *       200:
 *         description: Matching tasks, search query, and result count
 *       400:
 *         description: Invalid search query or limit
 */

router.get('/users/:id', analyticsController.getUserAnalytics);
router.get('/users', analyticsController.getUsersWithStats);
router.get('/tasks/search', analyticsController.searchTasks);

module.exports = router;
