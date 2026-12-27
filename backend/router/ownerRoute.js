import express from "express";
import authAdmin from "../middleware/authAdmin.js";
import {
  sendRequest,
  requestList,
  rejectRequest,
  ownerDetails,
} from "../controller/ownerController.js";

const ownerRoute = express.Router();

ownerRoute.get("/", authAdmin, requestList);
ownerRoute.get("/:id", authAdmin, ownerDetails);
ownerRoute.post("/request", sendRequest);
ownerRoute.delete("/delete/:id", authAdmin, rejectRequest);

export default ownerRoute;
