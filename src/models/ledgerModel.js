import mongoose from "mongoose";

const ledgerSchema = new mongoose.Schema({
    account: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "account",
        required: [true, "Ledger must be associated with an account"],
        index: true,
        immutable: true
    },

    amount: {
        type: Number,
        required: [true,"Amount is required for creating a ledger entry."],
        immutable: true,
    },

    transaction: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "transaction",
        required: [true, "Transaction is required for creating a ledger entry."],
        immutable: true
    },

    type: {
        type: String,
        enum: {
            values: ["CREDIT", "DEBIT"],
            message: "Type of ledger entry can be either CREDIT or DEBIT only"
        },
        required: [true, "Ledger entry type is required."],
        immutable: true
    }
}, {
    timestamps: true
});

const preventLedgerModification = function(){
    throw new Error("Ledger entries are immutable and cannot be modified or deleted");
}


ledgerSchema.pre("findOneAndDelete", preventLedgerModification);
ledgerSchema.pre("findOneAndUpdate", preventLedgerModification);
ledgerSchema.pre("findOneAndReplace", preventLedgerModification);

ledgerSchema.pre("update", preventLedgerModification);
ledgerSchema.pre("updateOne", preventLedgerModification);
ledgerSchema.pre("updateMany", preventLedgerModification);

ledgerSchema.pre("deleteOne", preventLedgerModification);
ledgerSchema.pre("deleteOne",{document: true, query: false}, preventLedgerModification);
ledgerSchema.pre("deleteMany", preventLedgerModification);

ledgerSchema.pre("replaceOne", preventLedgerModification);

const ledgerModel = mongoose.model("ledger", ledgerSchema);

export default ledgerModel;
