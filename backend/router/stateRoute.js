import express from "express";
import authAdmin from "../middleware/authAdmin.js";
import { addState, stateList } from "../controller/stateController.js";

const stateRoute = express.Router();

stateRoute.get("/", stateList);
stateRoute.post("/add", authAdmin, addState);

export default stateRoute;
