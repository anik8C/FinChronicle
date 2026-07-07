import express from "express";
import authMiddleware from "../middlewares/authMiddleware.js";
import {createAccount, getAllAccounts, getAccountBalance} from "../controllers/accountController.js";

const router = express.Router();

router.post("/", authMiddleware, createAccount);
router.get("/", authMiddleware, getAllAccounts);
router.get("/balance/:accountID", authMiddleware, getAccountBalance);

export default router;

