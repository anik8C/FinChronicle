import mongoose from "mongoose";
import transactionModel from "../models/transactionModel.js";
import accountModel from "../models/accountModel.js";
import ledgerModel from "../models/ledgerModel.js";
import { sendTransactionEmail, sendFailedTransactionEmail } from "../services/emailService.js";


/**
 * -Create a new transaction
 * 10-STEP TRANSFER FLOW:
    * 1. Validate request.
    * 2. Check account status.
    * 3. Validate idempotency key.
    * 4. Create transaction (PENDING).
    * 5. Derive sender balance from ledger.
    * 6. Create DEBIT ledger entry for sender.
    * 7. Create CREDIT ledger entry for receiver.
    * 8. Mark transaction COMPLETED
    * 9. Commit MongoDB session.
    * 10. Send email notification.
 */

const TransactionController = async (req, res) => {

    /**
     * 1. Validate Request
     */
    const { sender, receiver, amount, idempotencyKey } = req.body;

    if (!sender || !receiver || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "sender, receiver, amount and idempotencyKey are required"
        }
        )
    }

    const senderAccount = await accountModel.findOne({
        _id: sender,
        user: req.user._id
    });



    const receiverAccount = await accountModel.findOne({
        _id: receiver
    });

    if (!senderAccount || !receiverAccount) {
        return res.status(400).json({
            message: "Invalid senderAccount or receiverAccount"
        })
    }

    /**
     * 2. Check account status
    */
    if (senderAccount.status !== "ACTIVE" || receiverAccount.status !== "ACTIVE") {
        return res.status(400).json({
            message: "Both senderAccount and receiveraccount must be active to process a transaction"
        });
    }


    /**
     * 3. Validate idempotencyKey by creating a Transaction document with "PENDING" status.
    */
    let transaction;
    try {
        transaction = await transactionModel.create({
            sender,
            receiver,
            amount,
            status: "PENDING",
            idempotencyKey
        });
    }
    catch (error) {
        if (error.code === 11000) {

            const existingTransaction = await transactionModel.findOne({ idempotencyKey });


            if (existingTransaction.status === "COMPLETED") {
                return res.status(200).json({
                    message: "Transaction already processed",
                    transaction: existingTransaction
                });
            }

            if (existingTransaction.status === "PENDING") {
                return res.status(200).json({
                    message: "Transaction is still processing"
                });
            }

            if (existingTransaction.status === "FAILED") {
                return res.status(400).json({ message: "Transaction failed, please try again." });
            }

            if (existingTransaction.status === "REVERSED") {
                return res.status(409).json({
                    message: "Transaction was reversed, please use new idempotencyKey"
                });
            }
        }
        return res.status(400).json({ message: "Failed to create transaction" });
    }

    /**
     * 4. Process transaction
     */
    const session = await mongoose.startSession();

    try {

        session.startTransaction();

        /**
         * 5. Derive sender balance from ledger.
         */
        const balance = senderAccount.balance;

        if (balance < amount) {
            await session.abortTransaction();
            session.endSession()
            await transactionModel.findByIdAndUpdate(transaction._id, { status: "FAILED" })

            return res.status(400).json({
                message: `Insufficient balance. Current balance is ${balance}. Requested amount is ${amount}.`
            })
        }

        const debitLedgerEntry = await ledgerModel.create([{
            account: sender,
            amount,
            transaction: transaction._id,
            type: "DEBIT"
        }], { session });

        // await new Promise(resolve => setTimeout(resolve, 1000 * 10)); // Simulate a delay of n seconds


        const creditLedgerEntry = await ledgerModel.create([{
            account: receiver,
            amount,
            transaction: transaction._id,
            type: "CREDIT"
        }], { session });

        await accountModel.findByIdAndUpdate(
            sender, { $inc: { balance: -amount } }, { session }
        );
        await accountModel.findByIdAndUpdate(
            receiver, { $inc: { balance: amount } }, { session }
        );


        transaction.status = "COMPLETED";
        await transaction.save({ session });

        await session.commitTransaction();
        session.endSession();

    } catch (error) {
        await session.abortTransaction();
        session.endSession();
        // console.log(error.message);
        return res.status(400).json({ message: "Transaction failed, please retry" })

        // await sendFailedTransactionEmail(req.user.email, req.user.name, amount, receiver);
    }

    res.status(200).json({
        message: "Transaction completed successfully",
        transaction
        });


    /**
     * 10. Send Email notification
     */
    await sendTransactionEmail(req.user.email, req.user.name, amount, receiver);

    return res.status(200).json({
        message: "Transaction completed successfully",
        transaction
    });
}


/**
 * Initial Transaction(For transferring initial funds using "System" user)
 */
const InitialTransactionController = async (req, res) => {
    const { receiver, amount, idempotencyKey } = req.body;

    if (!receiver || !amount || !idempotencyKey) {
        return res.status(400).json({
            message: "receiver, amount and idempotencyKey are required"
        }
        )
    }

    const receiverAccount = await accountModel.findOne({
        _id: receiver
    });

    if (!receiverAccount) {
        return res.status(400).json({
            message: "Invalid receiverAccount"
        })
    }
    const senderAccount = await accountModel.findOne({
        user: req.user._id
    });

    if (!senderAccount) {
        return res.status(400).json({
            message: "Invalid senderAccount"
        })
    }

    const transactionAlreadyExists = await transactionModel.findOne({
        idempotencyKey: idempotencyKey
    });

    if (transactionAlreadyExists) {
        if (transactionAlreadyExists.status === "COMPLETED") {
            return res.status(200).json({
                message: "Transaction already completed",
                transaction: transactionAlreadyExists
            });
        }
        else {
            return res.status(400).json({
                message: "Transaction already exists with this idempotencyKey, please use a new idempotencyKey"
            });
        }
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    const transaction = new transactionModel({
        sender: senderAccount._id,
        receiver,
        amount,
        status: "PENDING",
        idempotencyKey
    });

    const debitLedgerEntry = new ledgerModel({
        account: senderAccount._id,
        amount,
        transaction: transaction._id,
        type: "DEBIT"
    });

    await debitLedgerEntry.save({ session });

    const creditLedgerEntry = new ledgerModel({
        account: receiverAccount._id,
        amount,
        transaction: transaction._id,
        type: "CREDIT"
    });

    await creditLedgerEntry.save({ session });

    transaction.status = "COMPLETED";
    await transaction.save({ session });

    await session.commitTransaction();
    session.endSession();

    // await emailService.sendTransactionEmail(req.user.email, req.user.name, amount, receiver);
    return res.status(200).json({
        message: "Initial Transaction completed successfully",
        transaction
    });

}

export { TransactionController, InitialTransactionController };

