# Features added on top of StockWise v5

Everything from the original project is unchanged. These three features were added:

## A. AI demand forecasting (Reorder Insights)
- Predictions from historical sales (exponential smoothing), not fixed numbers
- Shows current stock, predicted demand, expected shortage, recommended reorder

## B. Multi-branch stock transfer (Branch Transfers)
- Transfer between your stores with approval + full history

## C. One-click reports (Reports)
- Inventory PDF, stock movement / low-stock / expiry / supplier Excel downloads

## Run
See README / start.sh — same as before:
1. MongoDB on localhost:27017
2. `./start.sh` or backend `npm run dev` + frontend `npm run dev`
