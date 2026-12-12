import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema({
    businessId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Business",
        required:true
    },
    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required:true
    },
    role:{
        enum:["owner","manager","employee"],
        type: String,
        required:true,
        trim:true,
        default:"employee"
    },
    isActive:{
        type:Boolean,
        default:true
    }
}, {timestamps:true});

membershipSchema.index({ businessId: 1, userId: 1 }, { unique: true });

const BusinessMembership = mongoose.model("BusinessMembership", membershipSchema);
export default BusinessMembership;