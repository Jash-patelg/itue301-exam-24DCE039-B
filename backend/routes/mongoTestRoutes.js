const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const Member = require('../models/Member');
const Borrowing = require('../models/Borrowing');
const mongoose = require('mongoose');

const handleValidationError = (error, res, next) => {
    if (error.name === 'ValidationError') {
        const errors = {};
        Object.keys(error.errors).forEach((key) => {
            errors[key] = error.errors[key].message;
        });
        return res.status(400).json({
            success: false,
            message: 'Validation Error',
            errors
        });
    }
    if (error.code === 11000) {
        return res.status(400).json({
            success: false,
            message: 'Duplicate key error',
            errors: error.keyValue
        });
    }
    next(error);
};

// POST /api/v1/test/book - Create a book (demonstrates schema validation)
router.post('/book', async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: 'MongoDB is not connected. Please set MONGO_URI in .env' });
        }
        const book = new Book(req.body);
        const savedBook = await book.save();
        res.status(201).json({ success: true, message: 'Book created successfully', data: savedBook });
    } catch (error) {
        handleValidationError(error, res, next);
    }
});

// POST /api/v1/test/member - Create a member (demonstrates schema validation)
router.post('/member', async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: 'MongoDB is not connected. Please set MONGO_URI in .env' });
        }
        const member = new Member(req.body);
        const savedMember = await member.save();
        res.status(201).json({ success: true, message: 'Member created successfully', data: savedMember });
    } catch (error) {
        handleValidationError(error, res, next);
    }
});

// POST /api/v1/test/borrowing - Create a borrowing (demonstrates schema validation + enum)
router.post('/borrowing', async (req, res, next) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ success: false, message: 'MongoDB is not connected. Please set MONGO_URI in .env' });
        }
        const borrowing = new Borrowing(req.body);
        const savedBorrowing = await borrowing.save();
        res.status(201).json({ success: true, message: 'Borrowing created successfully', data: savedBorrowing });
    } catch (error) {
        handleValidationError(error, res, next);
    }
});

module.exports = router;
