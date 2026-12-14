import Product from "../models/product.model.js";
import Category from "../models/category.model.js";
import Business from "../models/Business.model.js";
import BusinessMembership from "../models/BusinessMembership.model.js";
import mongoose from "mongoose";
import { protect } from "../middleware/auth.middleware.js";

export const createProduct = async (req, res) => {
  try {
    const { businessId } = req.params;
    const {
      productName,categoryId,sku,barcode,description,costPrice,sellingPrice,quantity,lowStockThreshold,
      unit,
    } = req.body;
    const userId = req.user._id;
    if (
      !mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(categoryId)
    ) {
      return res.status(400).json({ message: "Invalid Business ID or Category ID" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "Business not found" });
    }
    if (!business.isActive) {
      return res.status(400).json({ message: "Cannot add product to an inactive business" });
    }
    const member = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });
    if (!member) {
      return res.status(403).json({ message: "You are not a member of this business" });
    }
    const category = await Category.findOne({
      _id: categoryId,
      businessId,
      isActive: true,
    });
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }

    if (typeof productName !== "string" || !productName.trim() || typeof sku !== "string" || !sku.trim() || typeof unit !== "string" || !unit.trim()
    ) {
      return res.status(400).json({ message: "Enter valid product details" });
    }

    if ( typeof costPrice !== "number" || !Number.isFinite(costPrice) || costPrice < 0 ||
      typeof sellingPrice !== "number" || !Number.isFinite(sellingPrice) || sellingPrice < 0 ||typeof quantity !== "number" || !Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity < 0 ||  typeof lowStockThreshold !== "number" || !Number.isFinite(lowStockThreshold) || !Number.isInteger(lowStockThreshold) ||
      lowStockThreshold < 0
    ) {
      return res.status(400).json({ message: "Enter valid numeric values" });
    }

    const normalizedSku = sku.trim().toUpperCase()
    let normalizedBarcode;
    const existingSku = await Product.findOne({ businessId, sku:normalizedSku });
    
    if (existingSku) {
      return res.status(409).json({ message: "SKU already exists" });
    }

    if(barcode !== undefined && barcode !== null){
        if (typeof barcode !== "string" || !barcode.trim()) {
            return res.status(400).json({ message: "Enter a valid barcode" });
        }
        normalizedBarcode = barcode.trim()
        const existingBarcode = await Product.findOne({ businessId, barcode: normalizedBarcode });
        if (existingBarcode){
            return res.status(409).json({ message: "Barcode already exists" })
        };
    }
         
    
    
    
    if (description !== undefined && description !== null && typeof description !== "string") {
        return res.status(400).json({ message: "Enter a valid description" });
    }
    

    const product = new Product({
      businessId,
      productName: productName.trim(),
      sku: normalizedSku,
      barcode: normalizedBarcode,
      categoryId,
      description,
      costPrice,
      sellingPrice,
      lowStockThreshold,
      quantity,
      unit: unit.trim(),
    });
    await product.save();
    return res.status(201).json({ message: "Product added successfuly", product });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Product already exsits" });
    }
    console.error("An error occured while adding your product",error);
    return res.status(500).json({ message: "Internal Server error" });
  }
};

export const getProducts = async (req,res)=>{
    try {
        const { businessId } = req.params;
        const userId = req.user._id;
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({message:"Invalid Business ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message:"Business not found"});
        };

        if(!business.isActive){
            return res.status(400).json({message: "Cannot get product of an inactive business"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive:true});
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };

        const products = await Product.find({businessId,isActive:true});
        return res.status(200).json({products});
    } catch (error) {
        console.error("An error occured while fetching your products",error);
        return res.status(500).json({message:"Internal Server error"});
    };
};

export const getProduct = async (req,res)=>{
    try{
        const { businessId, productId} = req.params;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid Business or Product ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found."})
        };
        if(!business.isActive){
            return res.status(400).json({message: "This business is inactive."});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive:true})
        if(!member){
            return res.status(403).json({message: "You are not a member of this group"});
        };

        const product = await Product.findOne({businessId,_id:productId,isActive:true})
        if(!product){
            return res.status(404).json({message:"The product was not found"})
        }
        return res.status(200).json({product})
    }catch(error){
        console.error("An error occured while fetching your product",error);
        return res.status(500).json({message:"Internal Server error"});
    }
}

export const updateProduct = async (req,res)=>{
    try {
        const {businessId, productId} = req.params;
        const {productName,categoryId,sku,barcode,description,costPrice,sellingPrice,lowStockThreshold,unit} = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid Business or Product ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "This business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
        if(!member){
            return res.status(403).json({message:"You are not a member of this business"});
        };
        const product = await Product.findOne({businessId, _id:productId, isActive:true});
        if(!product){
            return res.status(404).json({message:"Product does not exist"});
        }

        if(categoryId !== undefined){
            if(!mongoose.isValidObjectId(categoryId)){
                return res.status(400).json({message: "Invalid categoryId"});
            };
            const category = await Category.findOne({
                _id: categoryId,
                businessId,
                isActive:true
            });

            if(!category){
                return res.status(404).json({message:"Category not found"});
            };
        };
        let normalizedSku ;
        if(sku !== undefined){
            if(typeof sku !== "string" || !sku.trim()){
                return res.status(400).json({message:"Enter a valid SKU"});
            };
            normalizedSku = sku.trim().toUpperCase();
            const existingSku = await Product.findOne({ businessId, sku:normalizedSku, _id:{
                $ne: productId
            } });
            if(existingSku) {
                return res.status(409).json({ message: "SKU already exists" });
            };
        };
    let normalizedBarcode;
    
    
    
    if(barcode !== undefined && barcode !== null){
        if (typeof barcode !== "string" || !barcode.trim()) {
            return res.status(400).json({ message: "Enter a valid barcode" });
        };
        normalizedBarcode = barcode.trim()
        const existingBarcode = await Product.findOne({ businessId, barcode: normalizedBarcode, _id: {$ne: productId} });
        if (existingBarcode){
            return res.status(409).json({ message: "Barcode already exists" });
        };
    }

        const updates = {}

        if(productName !== undefined) updates.productName = productName;
        if(categoryId !== undefined) updates.categoryId = categoryId;
        if(sku !== undefined) updates.sku = normalizedSku;
        if(barcode !== undefined) updates.barcode = normalizedBarcode;
        if(costPrice !== undefined) updates.costPrice = costPrice;
        if(sellingPrice !== undefined) updates.sellingPrice = sellingPrice;
        if(lowStockThreshold !== undefined) updates.lowStockThreshold = lowStockThreshold;
        if(unit !== undefined) updates.unit = unit;
        if(description !== undefined) updates.description = description;

        if (Object.keys(updates).length === 0) {

            return res.status(400).json({ message: "No valid fields provided for update" });
        };

        Object.assign(product, updates);
        await product.save();

        return res.status(200).json({message:"Product updated successfuly", product});
        
    } catch (error) {

        if (error.code === 11000) {
            return res.status(409).json({ message: "Product already exists" });
        };
        console.error("Error occured while updating the product", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const deactivateProduct = async (req,res)=>{
    try {
        const { businessId, productId } = req.params;
        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid business or product ID"});
        };
        const userId = req.user._id;
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "This business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
        if(!member){
            return res.status(403).json({message:"You are not a member of this business"});
        };
        const product = await Product.findOne({businessId, _id:productId, isActive:true});
        if(!product){
            return res.status(404).json({message:"Product does not exist"});
        };

        product.isActive = false;
        await product.save();
        return res.status(200).json({message: "Product deactivated successfully",product});

    } catch (error) {
        console.error("An error occured",error)
        return res.status(500).json({message:"Internal server error"})
    }
}