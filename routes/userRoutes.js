const express = require('express');

const {
  register,
  logon,
  logoff,
} = require('../controllers/userController');

const jwtMiddleware = require('../middleware/jwtMiddleware');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     UserRegistration:
 *       type: object
 *       required:
 *         - name
 *         - email
 *         - password
 *       properties:
 *         name:
 *           type: string
 *           minLength: 3
 *           maxLength: 30
 *           example: Alex Smith
 *         email:
 *           type: string
 *           format: email
 *           example: alex@example.com
 *         password:
 *           type: string
 *           format: password
 *           minLength: 8
 *           example: SecurePass123!
 *
 *     UserLogin:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           example: alex@example.com
 *         password:
 *           type: string
 *           format: password
 *           example: SecurePass123!
 *
 *     UserAuthResponse:
 *       type: object
 *       properties:
 *         name:
 *           type: string
 *         email:
 *           type: string
 *         csrfToken:
 *           type: string
 *
 *     RegistrationResponse:
 *       type: object
 *       properties:
 *         user:
 *           type: object
 *           properties:
 *             name:
 *               type: string
 *             email:
 *               type: string
 *             createdAt:
 *               type: string
 *               format: date-time
 *         welcomeTasks:
 *           type: array
 *           items:
 *             type: object
 *         transactionStatus:
 *           type: string
 *           example: success
 *         csrfToken:
 *           type: string
 */

/**
 * @swagger
 * /api/users/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Users]
 *     description: Creates a user account, generates three welcome tasks, and sets an authentication cookie. A valid reCAPTCHA token is required.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserRegistration'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RegistrationResponse'
 *       400:
 *         description: Bot verification failed, validation failed, or email already registered
 */
router.post('/register', register);

/**
 * @swagger
 * /api/users/logon:
 *   post:
 *     summary: Log in a user
 *     tags: [Users]
 *     description: Authenticates a user and sets an HTTP-only JWT cookie.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/UserLogin'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/UserAuthResponse'
 *       401:
 *         description: Invalid email or password
 */
router.post('/logon', logon);

/**
 * @swagger
 * /api/users/logoff:
 *   post:
 *     summary: Log out the current user
 *     tags: [Users]
 *     description: Clears the JWT authentication cookie.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged off successfully
 *       401:
 *         description: Authentication required
 */
router.post('/logoff', jwtMiddleware, logoff);

module.exports = router;
