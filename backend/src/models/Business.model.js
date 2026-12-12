import mongoose from "mongoose";

const businessSchema = new mongoose.Schema({
    businessName:{
        type: String,
        required:true,
        trim:true
    },
    businessType:{
        enum:["Retail shop","Restaurant",
            "Mini-Market",
            "Spa", 
            "Gym",
            "Electronics",
            "Cosmetics and beauty",
            "Clothing and fashion", 
            "Other"],
        type: String,
        required:true,
        trim:true
    },
    phone:{
        type: String,
        required:true,
        trim:true
    },
    email:{
        type:String,
        required:true,
        trim:true,
        lowercase:true
    },
    address:{
        type:String,
        required:true,
        trim:true
    },
    currency:{
        type:String,
        default: "KES"
    },
    createdBy:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required:true
    },
    isActive:{
        type:Boolean,
        default:true
    }
},
{timestamps:true}
)

const Business = mongoose.model("Business", businessSchema);
export default Business;