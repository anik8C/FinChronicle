import express from "express";
import {TransactionController} from "../controllers/transactionController.js";
import {InitialTransactionController} from "../controllers/transactionController.js";
import systemUserAuthMiddleware from "../middlewares/systemUserAuthMiddleware.js";
import authMiddleware from "../middlewares/authMiddleware.js";

const router = express.Router();

/**
 * POST api/transaction
 * create a new transaction
*/

router.post("/", authMiddleware, TransactionController);
router.post("/system/createInitialTransaction", systemUserAuthMiddleware, InitialTransactionController);

export default router;