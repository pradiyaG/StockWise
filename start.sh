#!/bin/bash
echo "Starting StockWise..."
echo "Make sure MongoDB is running on localhost:27017"
echo ""

# Start backend
cd "$(dirname "$0")/backend"
if [ ! -d "node_modules" ]; then
  echo "Installing backend dependencies..."
  npm install
fi
echo "Seeding database (if needed)..."
node src/utils/seed.js || true
echo "Starting backend on :5000..."
npm run dev &
BACKEND_PID=$!

# Start frontend
cd "$(dirname "$0")/frontend"
if [ ! -d "node_modules/react-router-dom" ]; then
  echo "Installing frontend dependencies..."
  npm install --no-bin-links
  npm install react-router-dom axios recharts lucide-react --no-bin-links
fi
echo "Starting frontend on :5173..."
npm run dev &
FRONTEND_PID=$!

echo ""
echo "StockWise is starting..."
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:5000"
echo "  API Docs: http://localhost:5000/api/docs"
echo ""
echo "Login: <category>@stockwise.com / <category>123 (e.g. pharmacy@stockwise.com / pharmacy123)"
echo ""
echo "Press Ctrl+C to stop both servers"
wait
