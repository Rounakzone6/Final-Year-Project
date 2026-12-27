import express from "express";
import authAdmin from "../middleware/authAdmin.js";
import authSuper from "../middleware/authSuper.js";
import upload from "../middleware/multer.js";
import {
  hostelList,
  hostelDetails,
  addHostel,
  editHostel,
  removeHostel,
  verifyHostel,
  unverifyHostel,
} from "../controller/hostelController.js";

const hostelRoute = express.Router();

hostelRoute.get("/", hostelList);
hostelRoute.get("/:id", hostelDetails);
hostelRoute.post("/add", authAdmin, addHostel);
hostelRoute.patch("/update/:id", authAdmin, upload.array("image", 3), editHostel);
hostelRoute.patch("/verify/:id", authSuper, verifyHostel);
hostelRoute.patch("/unverify/:id", authSuper, unverifyHostel);
hostelRoute.delete("/delete/:id", authAdmin, removeHostel);

export default hostelRoute;
