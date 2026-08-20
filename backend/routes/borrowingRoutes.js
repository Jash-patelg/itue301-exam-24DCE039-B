const express = require('express');
const router = express.Router();
const Borrowing = require('../models/Borrowing');
const mongoose = require('mongoose');
const { inMemoryBooks, inMemoryBorrowings } = require('../data');

router.get('/', async (req, res, next) => {
    try {
        if (mongoose.connection.readyState === 1) {
            const borrowings = await Borrowing.find().populate('memberId').populate('bookId');
            if (borrowings && borrowings.length > 0) {
                return res.status(200).json({ success: true, count: borrowings.length, data: borrowings });
            }
        }
        res.status(200).json({ success: true, count: inMemoryBorrowings.length, data: inMemoryBorrowings });
    } catch (error) {
        next(error);
    }
});

router.post('/', async (req, res, next) => {
    try {
        const { memberId, memberName, bookId, bookTitle, borrowDate, returnDate, status } = req.body;
        
        // Accept either memberId/bookId (MongoDB) or memberName/bookTitle (in-memory form)
        const memberStr = memberId || memberName;
        const bookStr = bookId || bookTitle;

        if (!memberStr || !bookStr || !borrowDate || !returnDate) {
            const error = new Error('Missing required fields: memberName/memberId, bookTitle/bookId, borrowDate, and returnDate are required');
            error.statusCode = 400;
            throw error;
        }

        if (mongoose.connection.readyState === 1) {
            try {
                // 1. Find or create the member
                let memberDoc;
                if (memberId) {
                    memberDoc = await mongoose.model('Member').findById(memberId);
                } else {
                    memberDoc = await mongoose.model('Member').findOne({ name: memberName });
                    if (!memberDoc) {
                        // Create a default member if it doesn't exist
                        memberDoc = await mongoose.model('Member').create({
                            name: memberName,
                            email: `${memberName.replace(/\s+/g, '').toLowerCase()}@library.com`,
                            department: 'General'
                        });
                    }
                }

                // 2. Find the book
                let bookDoc;
                if (bookId) {
                    bookDoc = await mongoose.model('Book').findById(bookId);
                } else {
                    // Search case-insensitive
                    bookDoc = await mongoose.model('Book').findOne({ title: new RegExp(`^${bookTitle}$`, 'i') });
                }

                if (!bookDoc) {
                    return res.status(404).json({ success: false, message: 'Book not found in database' });
                }

                // 3. Create the borrowing
                const newBorrowing = new Borrowing({ 
                    memberId: memberDoc._id, 
                    bookId: bookDoc._id, 
                    borrowDate, 
                    returnDate, 
                    status: status || 'borrowed' 
                });
                await newBorrowing.save();
                
                // 4. Update the book's availability depending on status
                bookDoc.available = (status === 'returned') ? true : false;
                await bookDoc.save();
                
                return res.status(201).json({ success: true, data: newBorrowing });
            } catch (dbError) {
                console.error("MongoDB Borrowing Error:", dbError);
                // If it fails, fallback to in-memory below
            }
        }

        // --- IN-MEMORY FALLBACK ---
        
        // 1. Connect each other: Update book availability depending on status
        const targetTitle = bookTitle || bookId;
        const bookIndex = inMemoryBooks.findIndex(b => b.title.toLowerCase() === targetTitle.toLowerCase());
        if(bookIndex !== -1) {
             inMemoryBooks[bookIndex].available = (status === 'returned') ? true : false;
        }

        // 2. Create the borrowing record
        const newMemBorrowing = { 
            id: inMemoryBorrowings.length + 1, 
            memberName: memberName || memberId,
            bookTitle: bookTitle || bookId,
            borrowDate, 
            returnDate, 
            status: status || 'borrowed' 
        };
        inMemoryBorrowings.push(newMemBorrowing);
        
        res.status(201).json({ success: true, data: newMemBorrowing });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
