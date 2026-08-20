import React, { useState, useEffect } from 'react';
import BookCard from '../components/BookCard';

const BooksPage = () => {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchBooks = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:5000/api/v1/books');
        if (!response.ok) {
          throw new Error('Failed to fetch books');
        }
        const result = await response.json();
        setBooks(result.data);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };
    fetchBooks();
  }, []);

  if (loading) {
    return <div className="loading"><h2>⏳ Loading books...</h2></div>;
  }

  if (error) {
    return <div className="error"><h2>❌ Error: {error}</h2><p>Make sure the backend server is running on port 5000.</p></div>;
  }

  return (
    <div className="books-page">
      <h1>📚 Library Books</h1>
      <p>Total Books: {books.length}</p>
      <div className="books-grid">
        {books.map((book, index) => (
          <BookCard
            key={book.isbn || index}
            title={book.title}
            author={book.author}
            category={book.category}
            available={book.available}
          />
        ))}
      </div>
    </div>
  );
};

export default BooksPage;
