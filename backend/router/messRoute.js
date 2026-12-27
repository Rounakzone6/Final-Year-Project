import express from "express";
import authAdmin from "../middleware/authAdmin.js";
import authSuper from "../middleware/authSuper.js";
import upload from "../middleware/multer.js";
import {
  messList,
  messDetails,
  addMess,
  editMess,
  removeMess,
  verifyMess,
  unverifyMess,
} from "../controller/messController.js";

const messRoute = express.Router();

messRoute.get("/", messList);
messRoute.get("/:id", messDetails);
messRoute.post("/add", authAdmin, addMess);
messRoute.patch("/update/:id", authAdmin, upload.array("image", 3), editMess);
messRoute.patch("/verify/:id", authSuper, verifyMess);
messRoute.patch("/unverify/:id", authSuper, unverifyMess);
messRoute.delete("/delete/:id", authAdmin, removeMess);

export default messRoute;
