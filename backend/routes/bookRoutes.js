const express = require('express');
const router = express.Router();
const Book = require('../models/Book');
const mongoose = require('mongoose');

const { inMemoryBooks } = require('../data');

router.get('/', async (req, res, next) => {
    try {
        if (mongoose.connection.readyState === 1) {
            const books = await Book.find();
            if (books && books.length > 0) {
                return res.status(200).json({ success: true, count: books.length, data: books });
            }
        }
        res.status(200).json({ success: true, count: inMemoryBooks.length, data: inMemoryBooks });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
