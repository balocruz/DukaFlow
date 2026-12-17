import Business from "../models/Business.model.js";
import BusinessMembership from "../models/BusinessMembership.model.js";
import Product from "../models/product.model.js";
import StockMovement from "../models/stockMovement.model.js";
import mongoose from "mongoose";

export const adjustStock = async (req,res)=>{
    const session = await mongoose.startSession()
 try {
    
    const {businessId, productId} = req.params;
    const userId = req.user._id;
    const { reason, physicalQuantity } = req.body;

    if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
        return res.status(400).json({message: "Invalid business or product ID"});
    };
    const business = await Business.findById(businessId);
    if(!business){
        return res.status(404).json({message:"Business not found"});
    };
    if(!business.isActive){
        return res.status(400).json({message: "This business is not active"});
    };

    const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
    if(!member){
        return res.status(403).json({message: "You are not a member of this business"});
    };
    if(!["owner", "manager"].includes(member.role)){
        return res.status(403).json({message: "You don't have permission to adjust the stock"});
    };

    let stockMovement

    await session.withTransaction(async ()=> {
        const product = await Product.findOne({businessId, _id:productId,isActive: true}).session(session);
        if(!product){
            const error = new Error("product not found");
            error.statusCode = 404;
            throw error;
        };
        if(typeof physicalQuantity !== "number" || !Number.isFinite(physicalQuantity) || !Number.isInteger(physicalQuantity) || physicalQuantity < 0 ){
            const error = new Error("Enter a valid numeric value");
            error.statusCode = 400;
            throw error;
        };
        
        const previousQuantity = product.quantity;
        const newQuantity = physicalQuantity;
        const quantityChange = newQuantity - previousQuantity;

        if(quantityChange === 0 ){
            return;
        }
        const result = await Product.updateOne({
                _id: productId,
                businessId,
                quantity: previousQuantity
            },{
                $set: {quantity: newQuantity}
            },{
                session
            })
        if(result.modifiedCount === 0){
            const error = new Error("Stock changed. Please try again.")
            error.statusCode = 409;
            throw error;
        }
        
        stockMovement = new StockMovement({
            businessId,
            productId,
            type: "adjustment",
            quantityChange: quantityChange,
            previousQuantity,
            newQuantity,
            reason,
            performedBy: userId,
            stockCategory: "sellable"
        });
        await stockMovement.save({session});
    })

    if(!stockMovement){
        return res.status(200).json({message:" No stock adjustment required"})
    };

    return res.status(200).json({message: "Stock adjusted successfully",stockMovement});
    
 } catch (error) {
    console.error("An error occured during the operation",error);
    return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
 } finally {
    await session.endSession();
 };
};

export const receiveStock = async (req,res)=>{
    const session = await mongoose.startSession()
    try {
        const { businessId, productId } = req.params;
        const {quantityReceived, reason} = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
        return res.status(400).json({message: "Invalid business or product ID"});
    };
    const business = await Business.findById(businessId);
    if(!business){
        return res.status(404).json({message:"Business not found"});
    };
    if(!business.isActive){
        return res.status(400).json({message: "This business is not active"});
    };

    const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
    if(!member){
        return res.status(403).json({message: "You are not a member of this business"});
    };
    if(!["owner", "manager"].includes(member.role)){
        return res.status(403).json({message: "You don't have permission to make changes to stocks"});
    };

    let stockMovement;
    if(typeof quantityReceived !== "number" || !Number.isFinite(quantityReceived) || !Number.isInteger(quantityReceived) || quantityReceived <= 0 ){
            return res.status(400).json({message: "Enter a valid numeric value"});
        };
    await session.withTransaction(async ()=>{
        const product = await Product.findOne({businessId,_id:productId,isActive:true}).session(session);
        if(!product){
            const error = new Error("Product not found");
            error.statusCode = 404;
            throw error;
        };

        const previousQuantity = product.quantity;
        const newQuantity = previousQuantity + quantityReceived;
        const quantityChange = newQuantity - previousQuantity;

        if(quantityChange === 0){
            return;
        };

        const result = await Product.updateOne({
                _id: productId,
                businessId,
                quantity: previousQuantity
            },{
                $set: {quantity: newQuantity}
            },{
                session
            })
        if(result.modifiedCount === 0){
            const error = new Error("Stock changed. Please try again.")
            error.statusCode = 409;
            throw error;
        };

        stockMovement = new StockMovement({
            businessId,
            productId,
            previousQuantity,
            newQuantity,
            quantityChange,
            reason,
            type: "stock_received",
            performedBy: userId,
            stockCategory: "sellable"
        })
        await stockMovement.save({session})
    });

    if(!stockMovement){
        return res.status(200).json({message:"Did not receive new stock"})
    };
    return res.status(200).json({message:"New stock added successfully", stockMovement})
    } catch (error) {
        console.error("An error occured during the operation",error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally {
        await session.endSession()
    }
}

export const reduceStock = async (req,res)=>{
    const session = await mongoose.startSession()
    try {
        const { businessId, productId } = req.params;
        const {quantityReduced, reason, type, stockCategory } = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
        return res.status(400).json({message: "Invalid business or product ID"});
    };
    const business = await Business.findById(businessId);
    if(!business){
        return res.status(404).json({message:"Business not found"});
    };
    if(!business.isActive){
        return res.status(400).json({message: "This business is not active"});
    };

    const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
    if(!member){
        return res.status(403).json({message: "You are not a member of this business"});
    };
    if(!["owner", "manager"].includes(member.role)){
        return res.status(403).json({message: "You don't have permission to make changes to stocks"});
    };

    let stockMovement;

    if(!["lost"].includes(type)){
        return res.status(400).json({message:"Invalid stock reduction type"})
    }
    if(stockCategory === undefined || typeof stockCategory !== "string"){
            return res.status(400).json({message: "Enter a valid stock category ('sellable' or 'damaged')"});
        };
    const normalizedCondition = stockCategory.trim().toLowerCase();
    await session.withTransaction(async ()=>{
        const product = await Product.findOne({businessId,_id:productId,isActive:true}).session(session);
        if(!product){
            const error = new Error("Product not found");
            error.statusCode = 404;
            throw error;
        };

        if(typeof quantityReduced !== "number" || !Number.isFinite(quantityReduced) || !Number.isInteger(quantityReduced) || quantityReduced <= 0 ){
            const error = new Error("Enter a valid numeric value");
            error.statusCode = 400;
            throw error;
        };

        if(!["sellable", "damaged"].includes(normalizedCondition)){
            const error = new Error("Stock category can either be  sellable or damaged");
            error.statusCode = 400;
            throw error;
        }
        const quantityField = normalizedCondition === "sellable" ? "quantity" : "damagedQuantity";
        const previousQuantity = product[quantityField];
        
        if(quantityReduced > previousQuantity){
            const error = new Error("Insufficient stock available");
            error.statusCode = 400;
            throw error;
        };
        const newQuantity = previousQuantity - quantityReduced;
        const quantityChange = newQuantity - previousQuantity;
        if(quantityChange === 0){
            return;
        };

        const result = await Product.updateOne({
                _id: productId,
                businessId,
                [quantityField]: previousQuantity
            },{
                $set: {[quantityField]: newQuantity}
            },{
                session
            })
        if(result.modifiedCount === 0){
            const error = new Error("Stock changed. Please try again.")
            error.statusCode = 409;
            throw error;
        };

        stockMovement = new StockMovement({
            businessId,
            productId,
            previousQuantity,
            newQuantity,
            quantityChange,
            reason,
            type,
            performedBy: userId,
            stockCategory:normalizedCondition
        })
        await stockMovement.save({session})
    });

    if(!stockMovement){
        return res.status(200).json({message:"Nothing happened to the stocks"})
    };
    return res.status(200).json({message:"Stock reduced successfully", stockMovement})
    } catch (error) {
        console.error("An error occured during the operation",error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally {
        await session.endSession();
    }
}

export const returnStock = async (req,res)=>{
    const session = await mongoose.startSession();
    try {
        const {businessId, productId} = req.params;
        const {quantityReturned, reason, condition} = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
        return res.status(400).json({message: "Invalid business or product ID"});
    };
    const business = await Business.findById(businessId);
    if(!business){
        return res.status(404).json({message:"Business not found"});
    };
    if(!business.isActive){
        return res.status(400).json({message: "This business is not active"});
    };

    const member = await BusinessMembership.findOne({businessId, userId: userId, isActive: true});
    if(!member){
        return res.status(403).json({message: "You are not a member of this business"});
    };
    if(!["owner", "manager"].includes(member.role)){
        return res.status(403).json({message: "You don't have permission to make changes to stocks"});
    };

    if(typeof quantityReturned !== "number" || !Number.isFinite(quantityReturned) || !Number.isInteger(quantityReturned) || quantityReturned <= 0){ 
        return res.status(400).json({message: "Enter a valid numeric value"});
    };

    let stockMovement;
    if(condition === undefined || typeof condition !== "string"){
        return res.status(400).json({message: "You must enter the condition of the good"})
    }
    const normalizedCondition = condition.trim().toLowerCase();

    if(!["good","damaged"].includes(normalizedCondition)){
        return res.status(400).json({message: "Condition can either be good or damaged"})
    }
    await session.withTransaction(async ()=>{
        const product = await Product.findOne({businessId,_id:productId,isActive:true}).session(session);
        if(!product){
            const error = new Error("Product not found");
            error.statusCode = 404;
            throw error;
        };

        const stockCategory = normalizedCondition === "good" ? "sellable" : "damaged";

        const previousQuantity = stockCategory === "sellable" ? product.quantity : product.damagedQuantity;
        const newQuantity = previousQuantity + quantityReturned;
        const quantityField = stockCategory === "sellable" ? "quantity" : "damagedQuantity";

        const result = await Product.updateOne({
                _id: productId,
                businessId,
                [quantityField]: previousQuantity
            },{
                $inc: {[quantityField]: quantityReturned}
            },{
                session
            })
        if(result.modifiedCount === 0){
            const error = new Error("Stock changed. Please try again.")
            error.statusCode = 409;
            throw error;
        };

        stockMovement = new StockMovement({
            businessId,
            productId,
            type:"customer_return",
            newQuantity,
            previousQuantity,
            quantityChange:quantityReturned,
            reason,
            performedBy: userId,
            stockCategory
        });
        await stockMovement.save({session});
    });
    return res.status(200).json({message:"Stock returned successfully",stockMovement});

    } catch (error) {
        console.error("An error occured during the operation",error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally{
        await session.endSession();
    };
}

export const purchaseReturn = async (req, res) => {
    const session = await mongoose.startSession();
    try {
        const {businessId,productId} = req.params;
        const {quantityReturned, reason, stockCategory } = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid Business or Product ID"});
        };
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business does not exist"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId, isActive:true});

        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };

        if(!["owner","manager"].includes(member.role)){
            return res.status(403).json({message: "You don't have permission to do this operation"});
        };

        let stockMovement;
        if(stockCategory === undefined || typeof stockCategory !== "string"){
            return res.status(400).json({message: "Enter a valid stock category ('sellable' or 'damaged')"});
        };
        const normalizedCondition = stockCategory.trim().toLowerCase();

        if(!["sellable","damaged"].includes(normalizedCondition)){
            return res.status(400).json({message: "Stock category must either be 'sellable' or 'damaged'"});
        };

        if(typeof quantityReturned !== "number" || !Number.isFinite(quantityReturned) || !Number.isInteger(quantityReturned) || quantityReturned <= 0){
            return res.status(400).json({message: "Enter a valid numeric value"});
        };
        await session.withTransaction(async ()=>{
            const product =  await Product.findOne({
                businessId,
                _id:productId,
                isActive:true
            }).session(session);

            if(!product){
                const error = new Error("Product not found");
                error.statusCode = 404;
                throw error;
            };;
            const previousQuantity = normalizedCondition === "sellable" ? product.quantity : product.damagedQuantity;
            if( quantityReturned > previousQuantity){
                const error = new Error("Insuffient stock for this purchase return");
                error.statusCode = 400;
                throw error;
            }
            const newQuantity = previousQuantity - quantityReturned;
            const quantityField = normalizedCondition === "sellable" ? "quantity" : "damagedQuantity";

            const result = await Product.updateOne({
                businessId,
                _id: productId,
                [quantityField]: previousQuantity
            },{
                $inc: {
                    [quantityField]: -quantityReturned
                }
            },{session});

            if(result.modifiedCount === 0){
                const error = new Error("Stock changed. Please try again later.");
                error.statusCode = 409;
                throw error;
            };

            stockMovement = new StockMovement({
                businessId,
                productId,
                quantityChange: -quantityReturned,
                newQuantity,
                previousQuantity,
                reason,
                performedBy: userId,
                type: "purchase_return",
                stockCategory: normalizedCondition
            });
            await stockMovement.save({session});
        });

        return res.status(200).json({message: "Stock returned successfuly", stockMovement});

    } catch (error) {
        console.error("An error occured while process the request", error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally {
        await session.endSession();
    };
}

export const openingStock = async (req,res)=>{
    const session = await mongoose.startSession();
    try {
        const {businessId, productId} = req.params;
        const {quantity} = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid business or product ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message:"Business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId,userId:userId,isActive:true});
        if(!member){
            return res.status(404).json({message: "You don't have permision to perform this operation"});
        };

        if(!["owner","manager"].includes(member.role)){
            return res.status(403).json({message:"Only the manager and the owner is allowed to do this"});
        };
        
        if(typeof quantity !== "number" || !Number.isFinite(quantity) || !Number.isInteger(quantity) || quantity <= 0){
            return res.status(400).json({message: "Please a valid numeric value"});
        };
        let stockMovement;
        await session.withTransaction(async ()=>{
            const product = await Product.findOne({businessId,_id:productId, isActive:true}).session(session);

            if(!product){
                const error = new Error("Product not found");
                error.statusCode = 404;
                throw error;
            };
            
            const existingMovement = await StockMovement.findOne({businessId,productId}).session(session);
            if(existingMovement){
                const error = new Error("Opening stock has already been recorded for this product");
                error.statusCode = 400;
                throw error;
            };

            if(product.quantity !== 0 || product.damagedQuantity !== 0){
                const error = new Error("Opening stock can only be set when existing stock is zero");
                error.statusCode = 400;
                throw error;
            }

            const previousQuantity = product.quantity;
            const newQuantity = quantity;
            product.quantity = newQuantity;
            await product.save({session})
            
            stockMovement = new StockMovement({
                businessId,
                productId,
                type:"opening_stock",
                previousQuantity,
                newQuantity,
                quantityChange: +quantity,
                stockCategory: "sellable"
            });

            await stockMovement.save({session});

        });
        return res.status(200).json({message:"Opening inventory set successfully",stockMovement});
    } catch (error) {
        console.error("An error occured during the process",error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally{
        await session.endSession()
    };
}

export const getProductStockHistory = async (req,res)=>{
    try {
        const {businessId, productId} = req.params;
        const userId = req.user._id;
        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid business or product ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business not active"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId,isActive:true})
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };
        const product = await Product.findOne({businessId, _id: productId, isActive: true});
        if(!product){
            return res.status(404).json({message: "Product not found"});
        };

        const stockMovements = await StockMovement.find({businessId,productId}).populate("productId","productName sku").populate("performedBy", "username email").sort({createdAt: -1});

        if(stockMovements.length === 0){
            return res.status(200).json({message: "No stock movements found",stockMovements});
        };

        return res.status(200).json({message: "Stock movements found successfully", stockMovements});
    } catch (error) {
        console.error("An error occured while fetching stock movements",error);
        return res.status(500).json({message: "Internal server error"});
    };
};

export const getBusinessStockHistory = async (req,res)=>{
    try {
        const {businessId} = req.params;
        const userId = req.user._id;
        if(!mongoose.isValidObjectId(businessId) ){
            return res.status(400).json({message: "Invalid business ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message: "Business not active"});
        };

        const member = await BusinessMembership.findOne({businessId, userId: userId,isActive:true})
        if(!member){
            return res.status(403).json({message: "You are not a member of this business"});
        };
        
        const stockMovements = await StockMovement.find({businessId}).populate("productId","productName sku").populate("performedBy", "username email").populate("businessId", "businessName").sort({createdAt: -1});

        if(stockMovements.length === 0){
            return res.status(200).json({message: "No stock movements found",stockMovements});
        };

        return res.status(200).json({message: "Stock movements found successfully", stockMovements});
    } catch (error) {
        console.error("An error occured while fetching the history",error);
        return res.status(500).json({message: "Internal Server error"});
    };
};

export const transferStock = async (req, res)=>{
    const session = await mongoose.startSession();

    try {
        const {businessId, productId} = req.params;
        const {quantityTransfered,from,to,reason} = req.body;
        const userId = req.user._id;

        if(!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(productId)){
            return res.status(400).json({message: "Invalid business or product ID"});
        };

        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({message: "Business not found"});
        };
        if(!business.isActive){
            return res.status(400).json({message:"Business is inactive"});
        };

        const member = await BusinessMembership.findOne({businessId,userId:userId,isActive:true});
        if(!member){
            return res.status(404).json({message: "You don't have permision to perform this operation"});
        };

        if(!["owner","manager"].includes(member.role)){
            return res.status(403).json({message:"Only the manager and the owner is allowed to do this"});
        };

        if(typeof quantityTransfered !== "number" || !Number.isFinite(quantityTransfered) || !Number.isInteger(quantityTransfered) || quantityTransfered <= 0){
            return res.status(400).json({message: "Enter a valid numeric value"});
        };
        const validCategories = ["sellable", "damaged"];
        
        if(typeof from !== "string" || typeof to !== "string" || !validCategories.includes(from.trim().toLowerCase()) || !validCategories.includes(to.trim().toLowerCase())){
            return res.status(400).json({message: "Both from and to must be sellable or damaged"});
        };
        const normalizedFrom = from.trim().toLowerCase();
        const normalizedTo = to.trim().toLowerCase();

        

        if(normalizedFrom === normalizedTo){
            return res.status(400).json({message: "Source and destination cannot be the same"});
        };

        let outgoingStockMovement;
        let incomingStockMovement;
        await session.withTransaction(async ()=>{
            const product = await Product.findOne({businessId, _id: productId, isActive:true}).session(session);
            if(!product){
                const error = new Error("Product not found");
                error.statusCode = 404;
                throw error;
            };

            const sourcePreviousQuantity = normalizedFrom === "sellable" ? product.quantity : product.damagedQuantity;
            if(quantityTransfered > sourcePreviousQuantity){
                const error = new Error("Insufficient stock");
                error.statusCode = 400;
                throw error;
            }
            const destinationPreviousQuantity = normalizedTo === "damaged" ? product.damagedQuantity : product.quantity;
            const sourceNewQuantity = sourcePreviousQuantity - quantityTransfered;
            const destinationNewQuantity = destinationPreviousQuantity + quantityTransfered;
            const outgoingChange = sourceNewQuantity - sourcePreviousQuantity;
            const incomingChange = destinationNewQuantity - destinationPreviousQuantity;
            const sourceField = normalizedFrom === "sellable" ? "quantity" : "damagedQuantity";
            const destinationField = normalizedTo === "damaged" ? "damagedQuantity" : "quantity";
            
            const sourceResult = await Product.updateOne({
                _id: productId,
                businessId,
                [sourceField]: sourcePreviousQuantity
            },{
                $set: {[sourceField]: sourceNewQuantity}
            },{
                session
            })
            const destinationResult = await Product.updateOne({
                _id: productId,
                businessId,
                [destinationField]: destinationPreviousQuantity
            },{
                $set: {[destinationField]: destinationNewQuantity}
            },{session})
            if(sourceResult.modifiedCount === 0 || destinationResult.modifiedCount === 0){
                const error = new Error("Stock changed. Please try again.")
                error.statusCode = 409;
                throw error;
            };

            outgoingStockMovement = new StockMovement({
                businessId,
                productId,
                type: "transfer",
                newQuantity: sourceNewQuantity,
                previousQuantity: sourcePreviousQuantity,
                quantityChange: outgoingChange,
                stockCategory: normalizedFrom,
                reason,
                performedBy: userId
            });
            await outgoingStockMovement.save({session});
            incomingStockMovement = new StockMovement({
                businessId,
                productId,
                type: "transfer",
                newQuantity: destinationNewQuantity,
                previousQuantity: destinationPreviousQuantity,
                quantityChange: incomingChange,
                stockCategory: normalizedTo,
                reason,
                performedBy: userId
            });
            await incomingStockMovement.save({session});
        });
        return res.status(200).json({message: "Stock transfered successfully",incoming:incomingStockMovement, outgoing: outgoingStockMovement});
    } catch (error) {
        console.error("An error occured while transfering the stocks",error);
        return res.status(error.statusCode || 500).json({message: error.statusCode ? error.message : "Internal server error"});
    } finally{
        await session.endSession();
    }
}