import mongoose from 'mongoose';

const categorySchema = new mongoose.Schema({
    categoryName:{
        type: String,
        required:true,
        trim:true
    },
    businessId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Business',
        required:true
    },
    description:{
        type: String,
        trim:true,
    },
    isActive:{
        type: Boolean,
        default:true
    }
},{timestamps:true});

categorySchema.index({businessId: 1, categoryName:1},{unique:true, partialFilterExpression:{isActive:true}})

const Category = mongoose.model('Category', categorySchema);

export default Category;