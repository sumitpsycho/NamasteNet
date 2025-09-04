import jwt from "jsonwebtoken";
import  User from "../models/User.js";



// this is basically used for onboarding process , if the user which has logged in with its jwt cookies that user will only be allowed to visit onboarding page or else we will print error message telling invalid jwt token (protectRoute function)
export const protectRoute = async ( req, res, next) => {

   try {
   const token = req.cookies.jwt;
   
   // condition 1 : // token is either undefined , null , empty string
   if(!token){ 
      return res.status(401).json({message : "Unauthorised - No token provided"});
   }

   // if found decode it and verify it if it is valid , is signature right , isnt it expired , and decode it to obtain userId
      const decoded = jwt.verify(token,process.env.JWT_SECRET_KEY);
   
   
    if(!decoded){
       return res.status(401).json({message:"Unauthorized - Invalid token"});
    }

    const user = await User.findById(decoded.userId).select("-password");

    if(!user){
        return res.status(401).json({message: "Unauthorized - User not found"});
    }
    
    // as user is not found we will request for user
    req.user = user;

    next();
} 
    
    catch (error) {
    console.log("Error in protectRoute middleware", error);
    res.status(500).json({ message: "Internal Server Error"});
   }
   
}; 
   