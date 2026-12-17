import Business from "../models/Business.model.js";
import BusinessMembership from "../models/BusinessMembership.model.js";
import Product from "../models/product.model.js";
import StockMovement from "../models/stockMovement.model.js";
import mongoose from "mongoose";

export const getLowStockProducts = async (req,res) => {
    try {
        const {businessId} = req.params;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({message: "Invalid business ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };

        const products = await Product.find({businessId, isActive: true, $expr: {$lte: ["$quantity", "$lowStockThreshold"]}});
        if(products.length === 0){
            return res.status(200).json({message: "No low stoct products found", total: 0,products: []});
        };
        return res.status(200).json({message: "Low stock products retrived successfuly",total: products.length, products});
    } catch (error) {
        console.error("An error ocurred while fetching products", error);
        return res.status(500).json({message: "Internal server error"});
    };
};

export const getInventorySummary = async (req,res)=>{
    try{
        const {businessId} = req.params;
        const userId = req.user._id;
        
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({message: "Invalid businessId"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business not active"});
        };
        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };

        const inventorySummary = await Product.aggregate([
            {
                $match: {
                    businessId: new mongoose.Types.ObjectId(businessId),
                    isActive: true
                }
            },{
                $group:{
                    _id: null,
                    totalSellableStock: { $sum: "$quantity"},
                    totalDamagedStock: { $sum: "$damagedQuantity"},
                    totalProducts: { $sum: 1},
                    outOfStockProducts: {
                        $sum:{
                            $cond:[{$eq:["$quantity",0]},1,0]
                        }
                    }
                }
            }
        ]);
        const summary = inventorySummary[0] || {
            totalSellableStock:0,
            totalDamagedStock: 0,
            totalProducts: 0,
            outOfStockProducts: 0
        };

        return res.status(200).json({message: "Invetory summary retrieved successfully", summary});
    }catch(error){
        console.error("An error occured while retrieving summary",error);
        return res.status(500).json({message: "Internal server error"});
    };
};

export const getInventoryValuation = async(req,res)=>{
    try {
      const {businessId} = req.params;
      const userId = req.user._id;
      
      if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({message: "Invalid businessId"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business not active"});
        };
        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };

        const stockValuation = await Product.aggregate([
            {
                $match :{
                   businessId: new mongoose.Types.ObjectId(businessId),
                isActive: true
                }
            },{
                $group : {
                    _id: null,
                    sellableInvetoryValue: {$sum: {$multiply: ["$quantity", "$costPrice"]}},
                    damagedInvetoryValue: {$sum: {$multiply: ["$damagedQuantity", "$costPrice"]}}
                }
            }
        ]);

        const valuationTotals = stockValuation[0] || {
            sellableInvetoryValue:0,
            damagedInvetoryValue: 0
        };
        const totalInventoryValue = valuationTotals.sellableInvetoryValue + valuationTotals.damagedInvetoryValue;

        return res.status(200).json({message: "Stock valuation successful", valuation: {
            ...valuationTotals,
            totalInventoryValue
        }});
    } catch (error) {
        console.error("An error occured while valuating the stock",error);
        return res.status(500).json({message:"Internal Server error"});
    };
};