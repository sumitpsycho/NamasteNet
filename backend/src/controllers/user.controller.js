import User from "../models/User.js";
import FriendRequest from "../models/FriendRequest.js";

// Logic behind this is : I should not be able to see my profile in recommended users and also not my friends thats the first condition
export async function getRecommendedUsers(req,res) {

try {
    const currentUserId = req.user.id;
    const currentUser = req.user;

    const recommendedUsers = await User.find({
        $and: [
            { _id: { $ne: currentUserId } },  // exclude current user    ne: not equal
            { $id: { $nin: currentUser.friends } }, // exclude current users friends  nin: not in 
            { isOnboarded: true },
        ],
    });
    res.status(200).json(recommendedUsers);
} catch (error) {
    console.error("Error in getRecommendedUsers controller", error.message);
    res.status(500).json({ message:"Internal Server Error" });
  }
}

// Logic : we want only the friends of the users and also with userid I want various other fields so we use .populate method
export async function getMyFriends(req,res) {
     try {
        const user = await User.findById(req.user.id)
        .select("friends")
        .populate("friends", "fullName profilePic nativeLanguage learningLanguage");
       
        res.status(200).json(user.friends);
     } catch (error) {
        console.error("Error in getMyFriends controller", error.message);
        res.status(500).json({message: "Internal server error"});
     }
}

// Send friend request
export async function sendFriendRequest(req,res) {
try {
    const myId = req.User.id;
    const { id: recipientId } = req.params;

    // prevent sending req to yourself
    if(myId === recipientId) {
        return res.status(400).json({ message: "You can't send friend request to yourself" });
    }

    const recipient = await User.findById(recipientId);
    if(!recipient) {
        return res.status(404).json({ message: "Recipient not found" });
    }

    // check if user is already friend
    if(recipient.friends.includes(myId)) {
        return res.status(400).json({ message: "You are already friends with this user"});
    }
    
    // check if req already exists
    const existingRequest = await FriendRequest.findOne({
        $or: [
            // if I am sender 
            { sender: myId, recipient: recipientId },
            // if I am receiver
            { sender: recipientId, recipient: myId }, 
        ],
    });

    // so if there is a existing request
    if(existingRequest){
        return res.status(400).json({ message: "A friend request already exists betwenn you and this user"});
    }

    // now after having all checks we can create a friend request
    const friendRequest = await FriendRequest.create({
        sender: myId,
        recipient: recipient,
    });
    
    res.status(201).json(friendRequest);

} catch (error) {
   console.error("Error in sendFriendRequest controller:", error.message);
   res.status(500).json({ message: "Intenal Server Error" }); 
}
}

// accept friend request
export async function acceptFriendRequest(req,res) {
  try {
    const { id: requestId } = req.params;

    const friendRequest = await FriendRequest.findById(requestId);

    if(!friendRequest) {
        return res.status(404).json({ message : "Friend request not found" });
    }

    // verify the current user (jisko request aayi hai) if he is the recipient
    if(friendRequest.recipient.toString() !== req.user.id) {
        return res.status(403).json({ message: "You are not authorized to accept this request" });
    }

    friendRequest.status = "accepted";
    // save in DB
    await friendRequest.save();

    // add each user to the others friends array
    // $addToSet: adds elements to an array only if they do not already exists

    await User.findByIdAndUpdate(friendRequest.sender, {
        $addToSet: { friends: friendRequest.recipient },
    });

     await User.findByIdAndUpdate(friendRequest.sender, {
        $addToSet: { friends: friendRequest.recipient },
    });
    
    res.status(200).json({ message : "Friend Request accepted" });

  } catch (error) {
     console.log("Error in acceptFriendRequest controller:", error.message);
     res.status(500).json({ message: "Internal server error" });
  }
}

// In notifications page we would see the friend requests we got and also who accepted our friend request
export async function getFriendRequests(req,res) {
    try {
    const incomingReqs = await FriendRequest.find({
        // we are the recipient
        recipient: req.user.id,
        status:"pending",
        // and we also want the senders info 
    }).populate("sender", "fullName profilePic nativeLanguage learningLanguage");
    
    const acceptedReqs = await FriendRequest.find({
        // we have send and someone has accepted
        sender: req.user.id,
        status:"accepted",
       // ans we also want to see the info of the receiver
    }).populate("recipient", "fullName profilePic");
    
    res.status(200).json({ incomingReqs, acceptedReqs});

    } catch (error) {
      console.log("Error in getPendingFriendRequests controller:", error.message);
      res.status(500).json({ message: "Internal Server Error" });
    }
}

// get outgoing friends request
export async function getOutgoingFriendReqs(req,res) {
  try {
    const outgoingRequests = await FriendRequest.find({
        sender: req.user.id,
        status: "pending",
    }).populate("recipient", "fullName profilePic nativeLanguage learningLanguage");

    res.status(200).json(outgoingRequests);

  } catch (error) {
    console.log("Error in getOutgoingFriendReqs controller:", error.message);
    res.status(500).json({ message: "Internal Server Error"});
  }
}
