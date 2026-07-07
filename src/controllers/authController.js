import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import {sendRegistrationEmail} from "../services/emailService.js";

const registerUser = async(req, res) => {
    const {email, name, password} = req.body;

    const isExists = await userModel.findOne({
        email: email
    })

    if(isExists){
        return res.status(422).json({
            message: "User with this email already exists",
            status: "failed"
        });
    }

    const user = await userModel.create({
        name: name,
        email: email,
        password: password
    });

    const token = jwt.sign(
        {userID: user._id}, 
        process.env.JWT_SECRET_KEY,
        {expiresIn: "3d"}
    );

    res.cookie("token", token);

    res.status(201).json({
        message: "User successfully registered.",
        user: {
            id: user._id,
            email: user.email,
            name: user.name
        }
    });

    await sendRegistrationEmail(user.email, user.name);

}

const loginUser = async (req, res) => {

    const {email, password} = req.body;

    const user = await userModel.findOne({email}).select("+password");

    if(!user){
        return res.status(401).json({message: "User with this email does not exist"});
    }

    const isLegitPassword = await user.comparePassword(password);

    if(!isLegitPassword){
        return res.status(401).json({
            message: "INVALID email or password",
        });
    }

    const token = jwt.sign(
        {userID: user._id}, 
        process.env.JWT_SECRET_KEY,
        {expiresIn: "3d"}
    );

    res.cookie("token", token);


    res.status(200).json({
        message: "Logged in successfully.",
        user: {
            id: user._id,
            name: user.name,
            email: user.email
        }
    });

}

export {registerUser, loginUser};