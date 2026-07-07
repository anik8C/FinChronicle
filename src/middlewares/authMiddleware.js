import jwt from "jsonwebtoken";
import userModel from "../models/userModel.js";

const authMiddleware = async (req, res, next) => {

    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

    if(!token){
        return res.status(401).json({message: "Unauthenticated"});
    }

    try{

        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        const user = await userModel.findById(decoded.userID);

        req.user = user;

        return next();


    }catch(err){

        res.status(401).json({
            message: "Unauthenticated. Token is invalid"
        });

    }
};

export default authMiddleware;
