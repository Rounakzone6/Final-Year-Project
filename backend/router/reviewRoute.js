import express from "express";
import authAdmin from "../middleware/authAdmin.js";
import upload from "../middleware/multer.js";
import {
  sendReview,
  reviewList,
  deleteReview,
} from "../controller/reviewController.js";

const reviewRoute = express.Router();

reviewRoute.get("/", reviewList);
reviewRoute.post("/add", upload.single("image"), sendReview);
reviewRoute.delete("/delete", authAdmin, deleteReview);
reviewRoute.delete("/delete/:id", authAdmin, deleteReview);

export default reviewRoute;
