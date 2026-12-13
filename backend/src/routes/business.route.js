import { protect } from "../middleware/auth.middleware.js";
import express from "express";
import { createBusiness, getMyBusinesses, getBusinessById, updateBusiness,deactivateBusiness, addBusinessMember, updateMembersRole, removeMember, getAllMembers } from "../controllers/business.controller.js";

const router = express.Router();

router.post("/", protect, createBusiness);
router.get("/", protect, getMyBusinesses);
router.get("/:businessId", protect, getBusinessById);
router.patch("/:businessId", protect, updateBusiness);
router.patch("/:businessId/deactivate", protect, deactivateBusiness);
router.post("/:businessId/members", protect, addBusinessMember);
router.patch("/:businessId/members/:memberId/role", protect, updateMembersRole);
router.patch("/:businessId/members/:memberId/remove", protect, removeMember);
router.get("/:businessId/members", protect, getAllMembers);
export default router;
