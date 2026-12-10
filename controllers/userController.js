const crypto = require('crypto');
const { promisify } = require('util');
const { randomUUID } = require('crypto');
const jwt = require('jsonwebtoken');

const scrypt = promisify(crypto.scrypt);
const { userSchema } = require('../validation/userSchema');
const prisma = require('../db/prisma');

const cookieFlags = (req) => {
  return {
    ...(process.env.NODE_ENV === 'production' && {
      domain: req.hostname,
    }),
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'None' : 'Lax',
  };
};

const setJwtCookie = (req, res, user) => {
  const payload = {
    id: user.id,
    csrfToken: randomUUID(),
  };

  const token = jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  res.cookie('jwt', token, {
    ...cookieFlags(req),
    maxAge: 3600000,
  });

  return payload.csrfToken;
};

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return salt + ':' + key.toString('hex');
}

async function verifyPassword(password, storedPassword) {
  if (
    typeof storedPassword !== 'string' ||
    !storedPassword.includes(':')
  ) {
    return false;
  }

  const separatorIndex = storedPassword.indexOf(':');
  const salt = storedPassword.slice(0, separatorIndex);
  const storedHex = storedPassword.slice(separatorIndex + 1);

  if (!salt || !/^[0-9a-f]+$/i.test(storedHex) || storedHex.length === 0) {
    return false;
  }

  const storedKey = Buffer.from(storedHex, 'hex');
  const derivedKey = await scrypt(password, salt, 64);

  return (
    storedKey.length === derivedKey.length &&
    crypto.timingSafeEqual(storedKey, derivedKey)
  );
}

async function register(req, res, next) {
  try {
    // Assignment 10: reCAPTCHA verification
    let isPerson = false;

    if (req.body.recaptchaToken) {
      const token = req.body.recaptchaToken;
      const params = new URLSearchParams();

      params.append('secret', process.env.RECAPTCHA_SECRET);
      params.append('response', token);
      params.append('remoteip', req.ip);

      const response = await fetch(
        'https://www.google.com/recaptcha/api/siteverify',
        {
          method: 'POST',
          body: params.toString(),
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
          },
        },
      );

      const data = await response.json();

      console.log('reCAPTCHA success:', data.success);
      console.log('reCAPTCHA error codes:', data['error-codes']);

      if (data.success) {
        isPerson = true;
      }

      delete req.body.recaptchaToken;
    } else if (
      process.env.RECAPTCHA_BYPASS &&
      req.get('X-Recaptcha-Test') === process.env.RECAPTCHA_BYPASS
    ) {
      isPerson = true;
    }

    if (!isPerson) {
      return res.status(400).json({
        message: 'Bot verification failed. Please complete the reCAPTCHA.',
      });
    }

    // Validate user information
    const { error, value } = userSchema.validate(req.body, {
      abortEarly: false,
    });

    if (error) {
      return res.status(400).json({
        message: 'Validation failed',
        details: error.details,
      });
    }

    const hashedPassword = await hashPassword(value.password);
    const email = value.email.trim().toLowerCase();

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: value.name,
          email,
          hashedPassword,
        },
        select: {
          id: true,
          name: true,
          email: true,
          createdAt: true,
        },
      });

      await tx.task.createMany({
        data: [
          {
            title: 'Complete your profile',
            priority: 'medium',
            userId: user.id,
          },
          {
            title: 'Add your first task',
            priority: 'high',
            userId: user.id,
          },
          {
            title: 'Explore the app',
            priority: 'low',
            userId: user.id,
          },
        ],
      });

      const welcomeTasks = await tx.task.findMany({
        where: {
          userId: user.id,
          title: {
            in: [
              'Complete your profile',
              'Add your first task',
              'Explore the app',
            ],
          },
        },
        select: {
          id: true,
          title: true,
          priority: true,
          isCompleted: true,
        },
        orderBy: {
          id: 'asc',
        },
      });

      return { user, welcomeTasks };
    });

    // Create JWT cookie and CSRF token
    const csrfToken = setJwtCookie(req, res, result.user);

    const publicUser = {
      name: result.user.name,
      email: result.user.email,
      createdAt: result.user.createdAt,
    };

    return res.status(201).json({
      user: publicUser,
      welcomeTasks: result.welcomeTasks,
      transactionStatus: 'success',
      csrfToken,
    });
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(400).json({
        error: 'Email already registered',
      });
    }

    return next(err);
  }
}

async function login(req, res, next) {
  const { email, password } = req.body || {};

  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(401).json({
      error: 'Invalid email or password',
    });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: {
        email: normalizedEmail,
      },
    });

    if (!user || !(await verifyPassword(password, user.hashedPassword))) {
      return res.status(401).json({
        error: 'Invalid email or password',
      });
    }

    const csrfToken = setJwtCookie(req, res, user);

    return res.status(200).json({
      name: user.name,
      email: user.email,
      csrfToken,
    });
  } catch (err) {
    return next(err);
  }
}

function logon(req, res, next) {
  return login(req, res, next);
}

function logoff(req, res) {
  res.clearCookie('jwt', cookieFlags(req));

  return res.status(200).json({
    message: 'Logged off successfully',
  });
}

module.exports = {
  register,
  login,
  logon,
  logoff,
};
