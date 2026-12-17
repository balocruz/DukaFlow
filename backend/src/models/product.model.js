import mongoose from "mongoose";

const productSchema = mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    businessId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: "Business",
    },
    categoryId:{
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref:"Category"
    },
    sku: {
      type: String,
      required: true,
      trim: true,
      uppercase:true
    },
    barcode: {
      type: String,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    costPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    sellingPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    quantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    damagedQuantity:{
      type: Number,
      default:0,
      min:0
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
    },
    unit: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true },
);
productSchema.index(
  {
    businessId: 1,
    sku: 1,
  },
  {
    unique: true,
  },
);
productSchema.index(
    {
        businessId:1,
        barcode:1
    },
    {
        unique:true,
        partialFilterExpression:{
            barcode:{
                $type:"string"
            }
        }
    })

const Product = mongoose.model("Product",productSchema)
export default Product