import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    sender: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Sender's account is required to complete a transaction"],
        index: true
    },

    receiver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Receiver's account is required to complete a transaction"],
        index: true
    },

    amount: {
        type: Number,
        required: [true, "Amount is required for creating a transaction"],
        min: [0, "Amount cannot be negative"]
    },

    status: {
        type: String,
        enum: {
            values: ["PENDING", "COMPLETED", "FAILED", "REVERSED"],
            message: "Status must be either PENDING, COMPLETED, FAILED or REVERSED",
        },
        default: "PENDING"
    },

    idempotencyKey: {
        type: String,
        unique: true,
        required: [true, "IdempotencyKey is required for creating a transaction."],
        index: true
    }
},{
    timestamps: true
});

const transactionModel = mongoose.model("transaction", transactionSchema);

export default transactionModel;