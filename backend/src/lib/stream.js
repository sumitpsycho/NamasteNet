// connecting our backend with stream and upserting our users over there

import {StreamChat } from "stream-chat";
import "dotenv/config";

const apiKey = process.env.STREAM_API_KEY;
const apiSecret = process.env.STREAM_API_SECRET;

if(!apiKey || !apiSecret){
    console.error("Stream API key or Secret is missing");
}

const streamClient = StreamChat.getInstance(apiKey,apiSecret);

// main function which is used to upsert our users to the stream database
export const upsertStreamUser = async (userData) => {
    try {
        await streamClient.upsertUsers([userData]);
        return userData;
    } catch (error) {
        console.error("Error upserting Stream user:", error);
    }
};

// Function to genrate token for user in stream 
export const generateStreamToken = (userId) => {
   try {
    // ensure userId is in string
    const userIdStr = userId.toString();
    return streamClient.createToken(userIdStr);
   } catch (error) {
      console.error("Error in generating Stream token:", error);
   }    
};