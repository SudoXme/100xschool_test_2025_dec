const express = require("express");
const jwt = require("jsonwebtoken");
const { classModel, userModel } = require("./db") // 1.The first error that happened was I didn't import userModel.
const { JWT_SECRET } = require("./config");
const { classIdZodSchema } = require("./types");
const authRouter = require("./routes/auth"); // 2.Next error was having a wrong concept about using the authRouter and classRouter.Instead of exporting them from the index.js file, I have to import them from there respective files (auth.js, class.js) and then use the function "router.use("/auth", authRouter) and router.use("class", classRouter) on them."
const classRouter = require("./routes/class");
const app = express();
const PORT = 3000;
app.use(express.json());

const router = express.Router(); // 3.Next error was defining the const router = express.Router() correctly (with a capital "R" instead of "r")

router.use("/auth", authRouter);
router.use("/class", classRouter);

router.get("/students", async (req, res) => {
  const authHeader = req.headers["authorization"] || req.headers["Authorization"];// 4.Then the error occured in defining the req.headers["Authorization"] correctly. I didn't use "s" in "headers"
  if (!authHeader) { // 5.This is another thing I learned. Putting check whether token is present or not
    return res.status(401).json({
      success: false,
      error: "Unauthorized, token missing or invalid"
    })
  }
  const token = authHeader.split(" ")[1];

  let payload; // 6.Next new thing I learned is checking the validation of the jwt token in a try, catch block   
  try {
    payload = jwt.verify(token, JWT_SECRET); // 7. Then I was using the wrong function (jwt.decode()) instead of jwt.verify() for the validation of jwt token 
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: "Unauthorized, token missing or invalid"
    })
  }
  
  const isTeacher = payload.role === "teacher";

  if(!isTeacher){
    return res.status(403).json({
      success: false,
      error: "Forbidden, Teacher access required"
    })
  }

  const { userId } = payload;
  const classData = await classModel.findOne({
    teacherId: userId
  })

  if (!classData) {// 8. Another thing I learned to checking whether the class exist or not.
    return res.status(404).json({
      success: false,
      error: "Class not found"
    })
  }

  const { studentIds } = classData;

  const students = await Promise.all(studentIds.map(async (studentId) => { //9. I came accross to this new thing, to promisify the continous db call with the help of Promise.all() function. Which makes sense because the entire piece of code should be an asynchronous call not just some part of it.
    const student = await userModel.findOne({ _id: studentId });
    if (student) {// 10.I learned a new habit of including these if checks in the code. To check whether the thing is present in db or not.
      const { password, role, ...rest } = student.toObject ? student.toObject() : student;// 11. This is another good skill I learned to convert the things I get back from the database to js objects with the help of the above piece of code which checks if the output from the db is object and if not then convert it to object.
      return rest;
    }
    return null;
  }));

  return res.status(200).json({
    success: true,
    data: students.filter(s => s !== null)
  })

})

router.post("/attendance/start", async (req, res) => {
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
  
  const isTeacher = payload.role === "teacher";

  if(!isTeacher){
    return res.status(403).json({
      success: false,
      error: "Forbidden, Teacher access required"
    })
  }

  const { classId } = req.body;

  const isValid = classIdZodSchema.safeParse({ classId });

  if(!isValid.success){
    return res.status(400).json({
      success: false,
      error: "Invalid request schema"
    })
  }

  const activeSession = {
    classId: classId,
    startedAt: new Date().toISOString(),
    attendance: {}
  }

  return res.status(200).json({
    success: true,
    data: {
      classId: activeSession.classId,
      startedAt: activeSession.startedAt
    }
  })

  /*
  await activeSessionModel.create({
    classId: classId,
    startedAt: new Date().toISOString(),
    attendance: {}
  })

  const activeSession = await activeSessionModel.findOne({
    classId: classId
  })

  return res.status(200).json({
    success: true,
    data: {
      classId: classId,
      startedAt: activeSession.startedAt
    }
  })

   * */
})


app.use("/", router);

app.listen(PORT, () => {
  console.log("App is running on port:", PORT);
})
