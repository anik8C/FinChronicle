import userModel from "../models/userModel.js";
import jwt from "jsonwebtoken";

const systemUserAuthMiddleware = async (req, res, next) => {
    const token = req.cookies.token || req.headers.authorization?.split(" ")[1];

    if(!token){
        return res.status(401).json({message: "Unauthenticated"});
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
        const user = await userModel.findById(decoded.userID).select("+systemUser");
        
        if(!user.systemUser){
            return res.status(401).json({message: "Unauthenticated"});
        }
        
        req.user = user;
        next();

    }catch(err){
        return res.status(401).json({
            message: "Unauthenticated. Token is invalid"
        });
    }
}

export default systemUserAuthMiddleware;



