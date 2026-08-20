const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
    name: { type: String, required: [true, 'name is required'] },
    email: { type: String, required: [true, 'email is required'], unique: true, sparse: true },
    phone: String,
    department: { type: String, required: [true, 'department is required'] }
}, { timestamps: true });

module.exports = mongoose.model('Member', memberSchema);
