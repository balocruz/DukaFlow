import express from "express";
import { adjustStock, receiveStock, reduceStock, returnStock, purchaseReturn, openingStock, getProductStockHistory, getBusinessStockHistory, transferStock } from "../controllers/stock.controller.js";
import { getLowStockProducts, getInventorySummary, getInventoryValuation } from "../controllers/inventoryReport.controller.js";
import { protect } from "../middleware/auth.middleware.js"

const router = express.Router();

router.get("/:businessId/stock/:productId/stock-history", protect, getProductStockHistory);
router.get("/:businessId/stock/inventory/status", protect, getLowStockProducts);
router.get("/:businessId/stock/inventory/summary", protect, getInventorySummary);
router.get("/:businessId/stock/inventory/valuation", protect, getInventoryValuation);
router.get("/:businessId/stock/history", protect, getBusinessStockHistory);
router.patch("/:businessId/stock/:productId/adjust",protect, adjustStock);
router.patch("/:businessId/stock/:productId/add",protect, receiveStock);
router.patch("/:businessId/stock/:productId/reduce",protect, reduceStock);
router.patch("/:businessId/stock/:productId/return",protect, returnStock);
router.patch("/:businessId/stock/:productId/purchase/return",protect, purchaseReturn);
router.patch("/:businessId/stock/:productId/set",protect, openingStock);
router.patch("/:businessId/stock/:productId/transfer",protect, transferStock);

export default router;
