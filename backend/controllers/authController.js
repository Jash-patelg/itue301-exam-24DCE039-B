const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const Customer = require('../models/Customer');

function generateJwtToken(customer) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured.');
  }

  return jwt.sign(
    {
      id: customer._id.toString(),
      role: customer.role
    },
    secret,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h'
    }
  );
}

function toSafeCustomer(customer) {
  return {
    id: customer._id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone || '',
    role: customer.role
  };
}

/**
 * POST /api/v1/auth/register
 * Public registration endpoint. Always assigns role 'customer'.
 */
async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body || {};

    if (typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Name is required and must be at least 2 characters.'
      });
    }

    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.'
      });
    }

    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Password is required and must be at least 6 characters.'
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Public registration must always assign role 'customer'
    const customer = await Customer.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: typeof phone === 'string' ? phone.trim() : '',
      role: 'customer'
    });

    const token = generateJwtToken(customer);

    return res.status(201).json({
      success: true,
      message: 'Customer registered successfully.',
      token,
      customer: toSafeCustomer(customer)
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/v1/auth/login
 * Authenticates a user and returns a 1-hour JWT + safe profile.
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== 'string' || !email.trim() || typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email and password are required.'
      });
    }

    const customer = await Customer.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!customer) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, customer.password);
    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    const token = generateJwtToken(customer);

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      customer: toSafeCustomer(customer)
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  register,
  login
};
