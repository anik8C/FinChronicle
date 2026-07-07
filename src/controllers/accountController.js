import accountModel from "../models/accountModel.js";

async function createAccount(req, res) {

    const account = await accountModel.create({
        user: req.user._id
    });

    return res.status(201).json({
        account
    });
}

async function getAllAccounts(req, res) {

    const accounts = await accountModel.find({
        user: req.user._id
    });

    return res.status(200).json({
        accounts
    });
}

const getAccountBalance = async (req, res) => {
    const account = await accountModel.findOne({
        _id: req.params.accountID,
        user: req.user._id,
        status: "ACTIVE"
    });

    if (!account) {
        return res.status(404).json({
            message: "Account not found"
        });
    }

    // account.balance = await account.getBalance();
    // await account.save();

    return res.status(200).json({
        account: req.params.accountID,
        balance: account.balance
    });
}

export { createAccount, getAllAccounts, getAccountBalance };
