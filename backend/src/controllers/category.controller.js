import Category from "../models/category.model.js";
import mongoose from "mongoose";
import Business from "../models/Business.model.js";
import BusinessMembership from "../models/BusinessMembership.model.js";

export const createCategory = async (req, res) => {
  try {
    const { businessId } = req.params;
    const { categoryName, description } = req.body;
    const userId = req.user._id;

    if (!mongoose.isValidObjectId(businessId)) {
      return res.status(400).json({ message: "Invalid Business ID" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "Business does not exist" });
    }
    if (!business.isActive) {
      return res
        .status(400)
        .json({ message: "Cannot add to an inactive business" });
    }
    const membership = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });
    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this business" });
    }
    const existingCategory = await Category.findOne({
      businessId,
      categoryName,
      isActive: true,
    });
    if (existingCategory) {
      return res.status(409).json({ message: "Category already exists" });
    }
    const newCategory = new Category({ categoryName, description, businessId });
    await newCategory.save();
    return res
      .status(201)
      .json({ message: "Category added successfuly", category: newCategory });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Category already existed" });
    }
    console.error("An error occured while creating the category", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getCategories = async (req, res) => {
  try {
    const { businessId } = req.params;
    const userId = req.user._id;
    if (!mongoose.isValidObjectId(businessId)) {
      return res.status(400).json({ message: "Invalid Business Id" });
    }
    const membership = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this business" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "business does not exist" });
    }
    if (!business.isActive) {
      return res
        .status(400)
        .json({ message: "Cannot add to an inactive business" });
    }
    const categories = await Category.find({ businessId, isActive: true });
    return res.status(200).json({ categories });
  } catch (error) {
    console.error("Error fetching categories", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getCategoryById = async (req, res) => {
  try {
    const { businessId, categoryId } = req.params;
    const userId = req.user._id;
    if (
      !mongoose.isValidObjectId(businessId) ||
      !mongoose.isValidObjectId(categoryId)
    ) {
      return res
        .status(400)
        .json({ message: "Invalid Business ID or Category ID" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "Business does not exist" });
    }
    if (!business.isActive) {
      return res
        .status(400)
        .json({ message: "Cannot get category if an inactive business" });
    }
    const membership = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });
    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this business" });
    }
    const category = await Category.findOne({
      _id: categoryId,
      businessId,
      isActive: true,
    });
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    return res.status(200).json({ category });
  } catch (error) {
    console.error("an error occurred while fetching", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { businessId, categoryId } = req.params;
    const { categoryName, description } = req.body;
    const userId = req.user._id;

    if (
      !mongoose.isValidObjectId(businessId) ||
      !mongoose.isValidObjectId(categoryId)
    ) {
      return res
        .status(400)
        .json({ message: "Invalid Business ID or Category ID" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "Business does not exist" });
    }
    if (!business.isActive) {
      return res
        .status(400)
        .json({ message: "Cannot update category of an inactive business" });
    }
    const membership = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });

    if (!membership) {
      return res
        .status(403)
        .json({ message: "You are not a member of this business" });
    }
    const category = await Category.findOne({
      _id: categoryId,
      businessId,
      isActive: true,
    });
    if (!category) {
      return res.status(404).json({ message: "Category not found" });
    }
    const updates = {};
    if (categoryName !== undefined) updates.categoryName = categoryName;
    if (description !== undefined) updates.description = description;
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "Novalid fields provided for update" });
    }
    if (Object.keys(updates).length === 0) {
      return res
        .status(400)
        .json({ message: "No valid fields provided for update" });
    }
    Object.assign(category, updates);
    await category.save();
    return res
      .status(200)
      .json({ message: "Category updated successfuly", category });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Category already exists" });
    }
    console.error("Error occured while updating the category", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const deactivateCategory = async (req, res) => {
  try {
    const { businessId, categoryId } = req.params;
    const userId = req.user._id;
    if (!mongoose.isValidObjectId(businessId) || !mongoose.isValidObjectId(categoryId)) {
      return res
        .status(400)
        .json({ message: "Invalid Business ID or Category ID" });
    }
    const business = await Business.findById(businessId);
    if (!business) {
      return res.status(404).json({ message: "The business does not exist" });
    }
    if (!business.isActive) {
      return res
        .status(400)
        .json({ message: "Cannot remove category of an inactive business" });
    }
    const member = await BusinessMembership.findOne({
      businessId,
      userId: userId,
      isActive: true,
    });
    if(!member){
        return res.status(403).json({message: "You are not a member of this group"})
    }
    if(member.role !== "owner" && member.role !== "manager"){
        console.log(member.role)
        return res.status(403).json({message: "Only the manager or the owner can remove the category"})
    }
    const category = await Category.findOne({
        _id: categoryId,
        businessId,
        isActive:true
    })
    if(!category){
        return res.status(404).json({message: "Category not found"})
    }
    category.isActive = false
    await category.save()
    return res.status(200).json({message:"Category deactivated successfuly",category})
 } catch (error) {
    console.error("An error occured",error)
    return res.status(500).json({message:"Internal server error"})
 }
};


