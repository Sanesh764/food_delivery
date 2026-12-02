import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
dotenv.config();
const app=express();
app.use(cors());
const port=process.env.PORT;

app.listen(port,()=>{
    console.log("server is listening on port",port);
    
})