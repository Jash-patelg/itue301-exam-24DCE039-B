import React from 'react';

const HomePage = () => {
  return (
    <div className="home-page">
      <h1>Welcome to the Library Book Management System</h1>
      <p>Manage books, members, and borrowing records efficiently.</p>
      <div className="features">
        <div className="feature-card">
          <h3>📖 Browse Books</h3>
          <p>View all available books in the library catalog.</p>
        </div>
        <div className="feature-card">
          <h3>📋 Borrow Books</h3>
          <p>Create borrowing records for library members.</p>
        </div>
        <div className="feature-card">
          <h3>👥 Member Management</h3>
          <p>Track library members and their borrowing history.</p>
        </div>
      </div>
    </div>
  );
};

export default HomePage;
