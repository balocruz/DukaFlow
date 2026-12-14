import express from "express"
import {createProduct, getProducts, getProduct, updateProduct,deactivateProduct } from "../controllers/product.controller.js"
import {protect} from "../middleware/auth.middleware.js"

const router = express.Router()

router.post("/:businessId/add", protect, createProduct)
router.get("/:businessId",protect,getProducts)
router.get("/:businessId/product/:productId",protect,getProduct)
router.patch("/:businessId/product/:productId/update",protect,updateProduct)
router.patch("/:businessId/product/:productId/delete",protect,deactivateProduct)

export default router