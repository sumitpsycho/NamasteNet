import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema({
fullName:{
    type:String,
    required:true,
},
email:{
    type:String,
    required:true,
    unique:true,
},
password:{
    type:String,
    required:true,
    minlength: 6,
},
bio:{
    type: String,
    default: "",
},
profilePic:{
    type:String,
    default:"",
},
nativeLanguage:{
    type:String,
    default:"",
},
learningLanguage:{
    type:String,
    default:"",
},
location:{
    type:String,
    default:"",
},
isOnboarded:{
    type: Boolean,
    default:false,
},
friends: [
    {
    // we will store the id of the friend in the array and it will be refernce to the User object
    type:mongoose.Schema.Types.ObjectId,
    ref:"User",
    },
],
},
{ timestamps:true }
);

// hash the password before storing it in db becoz if db is hacked then the hacker can see the passwords so we need to hash it
// PRE SAVE HOOK

userSchema.pre("save",async function (next) {

if(!this.isModified("password")) return next();

try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password,salt);
    next();
} catch (error) {
    next(error);
}
});

// Write a function to check if the password is correct while login 
  userSchema.methods.matchPassword = async function (enteredPassword){
    const isPasswordCorrect = await bcrypt.compare(enteredPassword , this.password);
    return isPasswordCorrect;
  }


const User = mongoose.model("User", userSchema);





export default User;