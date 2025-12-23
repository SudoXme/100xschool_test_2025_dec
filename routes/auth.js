const express = require("express");
const authRouter = express.Router();
const { userZodSchema, loginZodSchema } = require("../types")
const { userModel } = require("../db")
const jwt = require("jsonwebtoken")
const { JWT_SECRET } = require("../config")

authRouter.post("/signup", async (req, res) => {
  const { name, email, password, role } = req.body;
  const isValidUser = userZodSchema.safeParse({
    name,
    email, 
    password,
    role
  })

  if(!isValidUser.success){
    return res.status(400).json({
      success: false,
      error: "Invalid request schema"
    })
  }

  const userExist = await userModel.findOne({
    email: email
  })

  if (userExist) {
    return res.status(400).json({
      success: false,
      error: "Email already exist"
    })
  }

  await userModel.create({
    name,
    email,
    password,
    role
  })

  const newUser = await userModel.findOne({
    email: email
  })
  
  return res.status(201).json({
    success: true,
    data: {
      _id: newUser._id,
      name: newUser.name,
      email: newUser.email,
      role: newUser.role
    }
  })
})

authRouter.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const isValid = loginZodSchema.safeParse({
    email,
    password
  })

  if(!isValid.success) {
    return res.status(400).json({
      success: false,
      error: "Invalid request schema"
    })
  }

  const loginUserExist = await userModel.findOne({
    email: email
  })

  if(!loginUserExist){
    return res.status(400).json({
      success: false,
      error: "Invalid email or password"
    })
  }

  if(loginUserExist.password !== password){
    return res.status(400).json({
      success: false,
      error: "Invalid email or password"
    })
  }

  const jwtPayload = {
    userId: loginUserExist._id,
    role: loginUserExist.role
  }

  const JWT_TOKEN = jwt.sign(jwtPayload, JWT_SECRET);

  /*
    res.set({
      "Authorization": `Bearer ${JWT_TOKEN}`
    })
   * */

  return res.status(200).json({
    success: true,
    data: {
      token: JWT_TOKEN
    }
  })

})

authRouter.get("/me", async (req, res) => {
  const authHeader = req.headers["authorization"] || req.headers["Authorization"];
  if (!authHeader) {
    return res.status(401).json({
      success: false,
      error: "Unauthorized, token missing or invalid"
    })
  }
  const token = authHeader.split(" ")[1];

  let payload;
  try {
    payload = jwt.verify(token, JWT_SECRET);
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: "Unauthorized, token missing or invalid"
    })
  }

  const isValidToken = await userModel.findOne({
    _id: payload.userId
  })

  if(!isValidToken){
    return res.status(401).json({
      success: false,
      error: "Unauthorized, token missing or invalid"
    })
  }

  return res.status(200).json({
    success: true,
    data: {
      _id: isValidToken._id,
      name: isValidToken.name,
      email: isValidToken.email,
      role: isValidToken.role
    }
  })
})

module.exports = authRouter;
