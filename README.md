# 1. Project Name
Library Book Management System (Set B)

# 2. Frontend Setup and Run Command
The frontend is built with React. To set it up and run it:
```bash
cd frontend
npm install
npm start
```
The React application will open in your browser at `http://localhost:3000`.

# 3. Backend Setup and Run Command
The backend is built with Express.js. To set it up and run it:
```bash
cd backend
npm install
npm start
```
The Express API will run on `http://localhost:5000`. 
*(Note: When you start the backend, it will automatically connect to MongoDB and insert the 5 initial books for you).*

# 4. MongoDB Setup
This project uses MongoDB to store Books, Members, and Borrowing records.
1. Install **MongoDB Community Server** and **MongoDB Compass** on your computer.
2. Open MongoDB Compass and ensure you can connect to `mongodb://127.0.0.1:27017`.
3. The backend will automatically create a database named `libraryDB` and populate the `books` collection for you.

# 5. Required Environment Variables
You need an `.env` file in the `backend` folder. Create a file named `.env` inside the `backend` directory and add the following exactly:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/libraryDB
```
*(An `.env.example` file is also included in the repository for reference).*
