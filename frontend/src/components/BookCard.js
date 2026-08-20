import React from 'react';
import './BookCard.css';

const BookCard = ({ title, author, category, available }) => {
  return (
    <div className="book-card">
      <h3 className="book-title">{title}</h3>
      <p className="book-author"><strong>Author:</strong> {author}</p>
      <p className="book-category"><strong>Category:</strong> {category}</p>
      <span className={`availability-badge ${available ? 'available' : 'not-available'}`}>
        {available ? '✅ Available' : '❌ Not Available'}
      </span>
    </div>
  );
};

export default BookCard;
