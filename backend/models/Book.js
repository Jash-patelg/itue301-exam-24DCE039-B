const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema({
    title: { type: String, required: [true, 'title is required'] },
    author: { type: String, required: [true, 'author is required'] },
    category: { type: String, required: [true, 'category is required'] },
    isbn: { type: String, unique: true, sparse: true },
    available: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('Book', bookSchema);
