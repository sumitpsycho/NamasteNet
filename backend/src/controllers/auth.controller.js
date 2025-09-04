import User from "../models/User.js";
import jwt from "jsonwebtoken";
import { upsertStreamUser } from "../lib/stream.js";

// Signup function and all that goes behind signup 
export async function signup(req,res) {
   const{email,password,fullName}= req.body;

   try {
    
    // 1st condition - all things are required
    if(!email || !password || !fullName){
       return res.status(400).json({message:"All fields are required"});
    }

    // 2nd condition - password length should be greater than 6
    if(password.length < 6){
        return res.status(400).json({message: "Password must be at least 6 characters"});
    }
    
    // 3rd condition - email should be in correct format eg: sumit@gmail.com
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
    return res.status(400).json({ message: "Invalid email format" });
    }
    
    // if user already exists with a particular email
    const existingUser = await User.findOne({ email });
    // if user is present
    if( existingUser ){
        return res.status(400).json({message:"Email already exists, please use a different one"});
    }

    // now lets create avatar for the user
    const idx = Math.floor(Math.random() * 100) + 1; // this will genrate num between 1 to 100 for index
    const randomAvatar = `https://avatar.iran.liara.run/public/${idx}.png`; 
    
    // create new User
    const newUser = await User.create({
        email,
        fullName,
        password,
        profilePic: randomAvatar,
    })
    
    // CREATE THE USER IN STREAM AS WELL
       try {
        await upsertStreamUser({
        id: newUser._id.toString(),
        name: newUser.fullName,
        image: newUser.profilePic || "",
    });
        console.log(`Stream user created for ${newUser.fullName}`);
       } catch (error) {
          console.log("Error creating Stream user:", error);
       }

    // after creation and all its time for authentication of the user for this we create jwt token
    const token = jwt.sign({userId:newUser._id},process.env.JWT_SECRET_KEY,{
        expiresIn:"7d"
    })
    
    res.cookie("jwt",token, {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true, // prevent XSS attacks
        sameSite: "strict", // prevent CSRF attacks
        secure: process.env.NODE_ENV === "production" 
    });

    res.status(201).json({success:true, user:newUser})
    
   } catch (error) {
      console.log("Error in signup controller", error);
      res.status(500).json({message: "Internal Server Error"});
   }
}

// Login function and all that goes behind that 
export async function login(req,res) {

try {
    const{ email,password } = req.body;

    // condition - 1: While user login he needs to enter both name and password compulsorily
    if( !email || !password ) {
        return res.status(400).json({message: "All fields are required"});
    }

   
    // Check if a user with this email exists in the database (for login)
    const user = await User.findOne({ email });
    if(!user) return res.status(401).json({message: "Invalid email or password"});

    // Check password is correct by matchPassword function in User.js
    const isPasswordCorrect = await user.matchPassword(password)
    if(!isPasswordCorrect) return res.status(401).json({ message : "Invalid email or password"});
    
    // Now its time to authorise the user 
    
    const token = jwt.sign({userId:user._id},process.env.JWT_SECRET_KEY,{
        expiresIn:"7d"
    })
    
    res.cookie("jwt",token, {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true, // prevent XSS attacks
        sameSite: "strict", // prevent CSRF attacks
        secure: process.env.NODE_ENV === "production" 
    });

    res.status(200).json({success:true, user});

} catch (error) {
  console.log("Error in login controller",error.message);
  res.status(500).json({message : "Internal Server Error"});
  }
}

// Logout Function
export function logout(req,res) {
  // clear the cookies
    res.clearCookie("jwt");
    res.status(200).json({success : true , message: "Logout successful"});  
}

// Onboard function
export async function onboard(req, res){

    try {
        const userId = req.user._id;

        const { fullName , bio , nativeLanguage , learningLanguage , location } = req.body;

        if(!fullName || !bio ||  !nativeLanguage || !learningLanguage || !location ) {
            return res.status(400).json({
               message : "All fields are required",
               missingFeilds: [
                !fullName && "fullName",
                !bio && "bio",
                !nativeLanguage && "nativeLanguage",
                !learningLanguage && "learningLanguage",
                !location && "location",
               ].filter(Boolean),
            });
        }

        // now update the user
        const updatedUser = await User.findByIdAndUpdate
        (userId, 
        {
            // update all fields in the req.body
            ...req.body,
            isOnboarded: true,
        }, 
        {new:true}
    );

        if(!updatedUser) return res.status(404).json({message:"User not found"});
        
        // update the user info in stream
        try {
            await upsertStreamUser({
                id:updatedUser._id.toString(),
                name: updatedUser.fullName,
                image: updatedUser.profilePic || "",
            });
            console.log(`Stream user updated after onboarding for ${updatedUser.fullName}`);
        } catch (streamError) {
            console.log("Error updating Stream user during onboarding:", streamError.message);
        }

    res.status(200).json({ success:true, user: updatedUser });

    } catch (error) {
         console.error("Onboarding error:", error);
         res.status(500).json({ message:"Internal Server Error" });
    }
}