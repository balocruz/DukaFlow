import express from "express"
import { createCategory, getCategories, getCategoryById, updateCategory,deactivateCategory } from "../controllers/category.controller.js"
import {protect} from "../middleware/auth.middleware.js"
const router = express.Router()

router.post("/:businessId/add",protect,createCategory)
router.get("/:businessId/categories",protect,getCategories)
router.get("/:businessId/categories/:categoryId",protect,getCategoryById)
router.patch("/:businessId/categories/:categoryId/update",protect,updateCategory)
router.patch("/:businessId/categories/:categoryId/delete",protect,deactivateCategory)

export default router