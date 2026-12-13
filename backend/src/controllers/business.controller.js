import Business from '../models/Business.model.js';
import BusinessMembership from '../models/BusinessMembership.model.js';
import mongoose from 'mongoose';
import User from '../models/user.model.js';

export  const getMyBusinesses = async (req,res)=>{
    const loggedInUser = req.user._id;
    try{
        const memberships = await BusinessMembership.find({userId: loggedInUser, isActive: true}).populate('businessId');
        const businesses = memberships.map(membership => membership.businessId).filter(business => business !== null && business.isActive);
        return res.status(200).json({ businesses });
    }catch (error) {
        console.error("Error fetching businesses:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const getBusinessById = async (req,res)=>{
    const { businessId } = req.params;
    const userId = req.user._id;
    try{
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({ message: "Invalid business ID" });
        }
        const membership = await BusinessMembership.findOne({
            businessId,
            userId,
            isActive: true
        });
        if(!membership){
            return res.status(403).json({ message: "You do not have access to this business" });
        }
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({ message: "Business not found" });
        }
        return res.status(200).json({ business });
    }catch (error) {
        console.error("Error fetching business:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const createBusiness = async (req,res)=>{
    const { businessName, businessType, address, phone, email } = req.body;
    if(!businessName || !businessType || !address || !phone || !email){
            return res.status(400).json({ message: "All fields are required" });
        }

    const createdBy = req.user._id;
    const session = await mongoose.startSession();
    try{
        session.startTransaction();
        const business = new Business({ businessName, businessType, address, phone, email, createdBy });
        await business.save({session});
        
        const membership = new BusinessMembership({
            businessId: business._id,
            userId: createdBy,
            role: "owner"
        });
        await membership.save({session});
        await session.commitTransaction();
        return res.status(201).json({message: "Business created successfully", business});
        
    }catch (error) {
        await session.abortTransaction();
        console.error("Error creating business:", error);
        return res.status(500).json({ message: "Internal server error" });
    }finally{
        await session.endSession();
    }
}

export const updateBusiness = async (req,res)=>{
    const { businessId } = req.params;
    const { businessName, businessType, address, phone, email } = req.body;
    const userId = req.user._id;
    try{
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({ message: "Invalid business ID" });
        }
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({ message: "Business not found" });
        }
        if(!business.isActive){
            return res.status(400).json({ message: "Cannot update an inactive business" });
        }
        const membership = await BusinessMembership.findOne({
            businessId,
            userId,
            isActive:true
        });
        if(!membership || !["owner","manager"].includes(membership.role)){
            return res.status(403).json({ message: "You do not have permission to update this business" });
        }
        const updates= {}
        if(businessName !== undefined) updates.businessName = businessName;
        if(businessType !== undefined) updates.businessType = businessType;
        if(address !== undefined) updates.address = address;
        if(phone !== undefined) updates.phone = phone;
        if(email !== undefined) updates.email = email;

        if(Object.keys(updates).length === 0){
            return res.status(400).json({ message: "No valid fields provided for update" });
        }

        Object.assign(business, updates);
        await business.save();
        return res.status(200).json({ message: "Business updated successfully", business });
    }catch (error) {
        console.error("Error updating business:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const deactivateBusiness = async (req,res)=>{
    const { businessId } = req.params;
    const userId = req.user._id;
    try{
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({ message: "Invalid business ID" });
        }
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({ message: "Business not found" });
        }
        if(!business.isActive){
            return res.status(400).json({ message: "Business is already inactive" });
        }
        const membership = await BusinessMembership.findOne({
            businessId,
            userId,
            isActive:true
        });
        if(!membership || membership.role !== "owner"){
            return res.status(403).json({ message: "You do not have permission to deactivate this business" });
        }
        
        business.isActive = false;
        await business.save();
        return res.status(200).json({ message: "Business deactivated successfully" });
    }catch (error) {
        console.error("Error deactivating business:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const addBusinessMember = async (req,res)=>{
    try{
        const {businessId}= req.params;
        const {email, role} = req.body
        const currentUser = req.user._id;
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({ message: "Invalid business ID" });
        }
        const membership = await BusinessMembership.findOne({businessId, userId: currentUser, isActive:true});
        if(!membership || membership.role !== "owner"){
            return res.status(403).json({ message: "You do not have permission to add members to this business" });
        }
        const user = await User.findOne({email});
        if(!user){
            return res.status(404).json({message: "User not found"});
        }
        const existingMember = await BusinessMembership.findOne({businessId, userId: user._id, isActive:true});
        if(existingMember){
            return res.status(400).json({message: "User is already a member of this business"});
        }
        if(role && !["manager","employee"].includes(role)){
            return res.status(400).json({message: "Invalid role"});
        }
        if(!user.isActive){
            return res.status(400).json({message: "Cannot add an inactive user as a member"});
        }
        const newMembership = new BusinessMembership({
            businessId,
            userId: user._id,
            role,
            isActive: true
        });
        await newMembership.save();
        return res.status(201).json({message: "Member added successfully", membership: newMembership});
    }catch(err){
        console.error("Error adding business member:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}


export const updateMembersRole = async(req,res)=>{
    try{
        const {businessId, memberId} = req.params;
        const {role} = req.body;
        const currentUser = req.user._id;
        if(!mongoose.isValidObjectId(businessId)|| !mongoose.isValidObjectId(memberId)){
            return res.status(400).json({ message: "Invalid business ID or member ID" });
        }
        const membership = await BusinessMembership.findOne({businessId, userId: currentUser, isActive:true});
        if(!membership || membership.role !== "owner"){
            return res.status(403).json({ message: "You do not have permission to update member roles for this business" });
        }
        if(!["manager","employee"].includes(role)){
            return res.status(400).json({message: "Role must be either 'manager' or 'employee'"});
        }
        
        const member = await BusinessMembership.findOne({businessId, _id: memberId, isActive:true});
        if(!member){
            return res.status(404).json({message: "Member not found"});
        }
        if(member.role === "owner"){
            return res.status(400).json({ message: "Owner role cannot be updated" });
        }
        member.role = role;
        await member.save();
        return res.status(200).json({message: "Member role updated successfully", membership: member});
    }catch(err){
        console.error("Error updating member roles:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const removeMember = async (req,res)=>{
    try{
        const {businessId,memberId} = req.params;
        const userId = req.user._id;
        if(!mongoose.isValidObjectId(businessId)|| !mongoose.isValidObjectId(memberId)){
            return res.status(400).json({ message: "Invalid business ID or member ID" });
        }
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({ message: "Business not found" });
        }
        if(!business.isActive){
            return res.status(400).json({ message: "Cannot remove members from an inactive business" });
        }
        const membership = await BusinessMembership.findOne({businessId, userId: userId, isActive:true});
        if(!membership || membership.role !== "owner"){
            return res.status(403).json({ message: "You do not have permission to remove members from this business" });
        }
        const target = await BusinessMembership.findOne({businessId, _id: memberId, isActive:true});
        if(!target){
            return res.status(404).json({message: "Member not found"});
        }
        if(target.role === "owner"){
            return res.status(400).json({ message: "Owner cannot be removed" });
        }
        target.isActive = false;
        await target.save();
        return res.status(200).json({message: "Member removed successfully"});
    }catch(err){
        console.error("Error removing member:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

export const getAllMembers = async (req, res)=>{
    try{
        const {businessId} = req.params;
        const loggedInUser = req.user._id;
        
        if(!mongoose.isValidObjectId(businessId)){
            return res.status(400).json({ message: "Invalid business ID" });
        }
        const business = await Business.findById(businessId);
        if(!business){
            return res.status(404).json({ message: "Business not found" });
        }if(!business.isActive){
            return res.status(400).json({ message: "Cannot get members of an inactive business" });
        }

        const membership = await BusinessMembership.findOne({businessId, userId: loggedInUser, isActive:true});
        if(!membership){
            return res.status(403).json({ message: "You are not a member of this business" });
        }
        const members = await BusinessMembership.find({businessId, isActive:true}).populate('userId', 'username email');
        return res.status(200).json({members});
    }catch(err){
        console.error("Error getting all members:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
}

/* All the business functionality is done*/