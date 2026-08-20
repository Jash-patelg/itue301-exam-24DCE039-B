const inMemoryBooks = [
  { title: 'Introduction to Algorithms', author: 'Thomas H. Cormen', category: 'Computer Science', isbn: '978-0262033848', available: true },
  { title: 'Clean Code', author: 'Robert C. Martin', category: 'Software Engineering', isbn: '978-0132350884', available: true },
  { title: 'Design Patterns', author: 'Erich Gamma', category: 'Software Engineering', isbn: '978-0201633610', available: false },
  { title: 'The Pragmatic Programmer', author: 'David Thomas', category: 'Software Engineering', isbn: '978-0135957059', available: true },
  { title: 'Database System Concepts', author: 'Abraham Silberschatz', category: 'Computer Science', isbn: '978-0078022159', available: false }
];

const inMemoryBorrowings = [
  { id: 1, memberId: 'member1', bookId: 'book1', borrowDate: new Date(), returnDate: new Date(Date.now() + 7*24*60*60*1000), status: 'borrowed' },
  { id: 2, memberId: 'member2', bookId: 'book2', borrowDate: new Date(), returnDate: new Date(Date.now() + 14*24*60*60*1000), status: 'returned' }
];

module.exports = { inMemoryBooks, inMemoryBorrowings };
