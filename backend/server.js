require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const routes = require('./routes');
const requestLogger = require('./middleware/requestLogger');
const errorHandler = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(requestLogger);

app.get('/', (req, res) => {
    res.json({ message: 'Library Book Management System API', endpoints: ['/api/v1/books', '/api/v1/borrowings'] });
});

app.use('/api/v1', routes);

app.use(errorHandler);

if (process.env.MONGO_URI) {
    mongoose.connect(process.env.MONGO_URI, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
    }).then(async () => {
        console.log('Connected to MongoDB');
        
        // --- AUTO-SEED DATA INTO MONGODB ---
        const Book = require('./models/Book');
        const count = await Book.countDocuments();
        if (count === 0) {
            const { inMemoryBooks } = require('./data');
            await Book.insertMany(inMemoryBooks);
            console.log('MongoDB: Seeded initial 5 books.');
        }

    }).catch((err) => {
        console.error('MongoDB connection error:', err.message);
        console.log('Continuing without MongoDB (using in-memory data).');
    });
} else {
    console.log('MONGO_URI not provided. Running with in-memory data only.');
}

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
