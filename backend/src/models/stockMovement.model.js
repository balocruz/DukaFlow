import mongoose from "mongoose"

const stockMovementSchema = new mongoose.Schema({
    businessId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Business",
        required: true
    },
    productId:{
        type: mongoose.Schema.Types.ObjectId,
        ref:"Product",
        required:true
    },
    type:{
        type: String,
        required:true,
        enum: [
            "opening_stock",
            "stock_received",
            "sale",
            "customer_return",
            "damaged",
            "lost",
            "adjustment",
            "purchase_return",
            "transfer"
        ]
    },
    stockCategory:{
        type: String,
        required:true,
        enum:["sellable", "damaged"]
    },
    quantityChange:{
        type: Number,
        required: true,
        validate: {
            validator: value => value !== 0,
            message: "Quantity change cannot be zero"
        }
    },
    previousQuantity:{
        type: Number,
        required: true,
        min: 0
    },
    newQuantity:{
        type: Number,
        required: true,
        min: 0
    },
    reason:{
        type: String,
        trim: true
    },
    performedBy:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },
    referenceId: {
        type: mongoose.Schema.Types.ObjectId
    },
    referenceModel:{
        type: String,
        trim: true
    }
}, {timestamps:true})

const stockMovement = mongoose.model("StockMovement", stockMovementSchema)

export default stockMovement