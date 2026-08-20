import React, { useState } from 'react';

const BorrowPage = () => {
  const [formData, setFormData] = useState({
    memberName: '',
    bookTitle: '',
    borrowDate: '',
    returnDate: ''
  });
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:5000/api/v1/borrowings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const result = await response.json();
      if (result.success) {
        setSubmitted(true);
        setMessage('Borrowing record created successfully!');
        setFormData({ memberName: '', bookTitle: '', borrowDate: '', returnDate: '' });
      } else {
        setMessage('Error: ' + (result.message || 'Failed to create borrowing record'));
      }
    } catch (err) {
      setMessage('Error: Could not connect to server. Make sure backend is running.');
    }
  };

  return (
    <div className="borrow-page">
      <h1>📋 Borrow a Book</h1>
      
      {/* Live preview of form data as state changes */}
      <div className="form-preview">
        <h3>📝 Form Preview (Live State)</h3>
        <p><strong>Member Name:</strong> {formData.memberName || '(not entered)'}</p>
        <p><strong>Book Title:</strong> {formData.bookTitle || '(not entered)'}</p>
        <p><strong>Borrow Date:</strong> {formData.borrowDate || '(not selected)'}</p>
        <p><strong>Return Date:</strong> {formData.returnDate || '(not selected)'}</p>
      </div>

      <form onSubmit={handleSubmit} className="borrow-form">
        <div className="form-group">
          <label htmlFor="memberName">Member Name:</label>
          <input
            type="text"
            id="memberName"
            name="memberName"
            value={formData.memberName}
            onChange={handleChange}
            placeholder="Enter member name"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="bookTitle">Book Title:</label>
          <input
            type="text"
            id="bookTitle"
            name="bookTitle"
            value={formData.bookTitle}
            onChange={handleChange}
            placeholder="Enter book title"
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="borrowDate">Borrow Date:</label>
          <input
            type="date"
            id="borrowDate"
            name="borrowDate"
            value={formData.borrowDate}
            onChange={handleChange}
            required
          />
        </div>
        <div className="form-group">
          <label htmlFor="returnDate">Return Date:</label>
          <input
            type="date"
            id="returnDate"
            name="returnDate"
            value={formData.returnDate}
            onChange={handleChange}
            required
          />
        </div>
        <button type="submit" className="submit-btn">Submit Borrowing</button>
      </form>

      {message && (
        <div className={`message ${submitted ? 'success' : 'error'}`}>
          <p>{message}</p>
        </div>
      )}
    </div>
  );
};

export default BorrowPage;
