const express = require("express");
const classRouter = express.Router();
const jwt = require("jsonwebtoken")
const { JWT_SECRET } = require("../config")
const { userModel, classModel, attendanceModel } = require("../db")
const { classNameZodSchema, idZodSchema } = require("../types")

classRouter.post("/", async (req, res) => {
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

  const isTeacher = payload.role === "teacher"

  if(!isTeacher){
    return res.status(403).json({
      success: false,
      error: "Forbidden, teacher access required"
    })
  }

  const { className } = req.body;
  const isValid = classNameZodSchema.safeParse({
    className
  })

  if(!isValid.success) {
    return res.status(400).json({
      success: false,
      error: "Invalid request schema"
    })
  }

  await classModel.create({
    className: className,
    teacherId: payload.userId,
    studentIds: []
  })

  const classData = await classModel.findOne({
    teacherId: payload.userId
  })

  return res.status(201).json({
    success: true,
    data: classData
  })

})

classRouter.post("/:id/add-student", async (req, res) => {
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

  const isTeacher = payload.role === "teacher"

  if(!isTeacher){
    return res.status(403).json({
      success: false,
      error: "Forbidden, teacher access required"
    })
  }

  const { id } = req.params; // This is the classId
  const { studentId } = req.body;

  if (!studentId) {
    return res.status(400).json({
      success: false,
      error: "Student ID is required"
    })
  }

  const isValidId = idZodSchema.safeParse({
    studentId: studentId
  })

  if(!isValidId.success){
    return res.status(400).json({
      success: false,
      error: "Invalid request schema"
    })
  }

  // Verify the class belongs to this teacher
  const classData = await classModel.findOne({
    _id: id,
    teacherId: payload.userId
  })

  if (!classData) {
    return res.status(404).json({
      success: false,
      error: "Class not found or you don't have permission"
    })
  }

  // Verify the student exists
  const student = await userModel.findOne({ _id: studentId, role: 'student' });
  if (!student) {
    return res.status(404).json({
      success: false,
      error: "Student not found"
    })
  }

  // Add student to class if not already added
  if (!classData.studentIds.includes(studentId)) {
    await classModel.findByIdAndUpdate(id, {
      $push: { studentIds: studentId }
    })
  }

  const updatedClassData = await classModel.findById(id)

  return res.status(200).json({
    success: true,
    data: updatedClassData
  })
})

classRouter.get("/:id", async (req, res) => {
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

  const isTeacher = payload.role === "teacher"
  const isStudent = payload.role === "student"

  if(!isTeacher && !isStudent){
    return res.status(403).json({
      success: false,
      error: "Forbidden, access denied"
    })
  }

  const { id } = req.params;
  // First the code if it's a teacher Id

  if(isTeacher){
    const classData1 = await classModel.findOne({
      teacherId: id
    })

    if (!classData1) {
      return res.status(404).json({
        success: false,
        error: "Class not found"
      })
    }

    const { _id, className, teacherId } = classData1;
    const { studentIds } = classData1;
    // lets say this is the array for studentids = [12,34,32,525]
    // i have to itterate through this array of students and get the students _id, name and email from user database

    const students = await Promise.all(studentIds.map(async (studentId) => {
      return await userModel.findOne({
        _id: studentId
      })
    }))
    // I want the id, name and email of the student out of id, name, email, password and role
    /*
    *
    * {
    * _id
    * name
    * email
    * password
    * role
    * }
    *
    * */

    const studentDetail = []
    students.forEach( s => {
      if (s) {
        const {password, role, ...rest} = s.toObject ? s.toObject() : s
        studentDetail.push(rest)
      }
    })

    return res.status(200).json({
      success: true,
      data: {
        _id, 
        className,
        teacherId,
        studentDetail
      }
    })
  }

  // Now write the code if the its a student Id.
  if(isStudent){
    // Iterrate over the array of studentIds in the database and find the student 
    // We have different classes the classModel 
    // We have to find that model of class which have that student
    // There is an array in the class model I have to itterate through that array
    /*
    const classData2 = await classModel.findOne({
      {$something : {studentIds.filter(s => s=== id)}}
    })
     * */

    const allClasses = await classModel.find({});
    const studentClasses = allClasses.filter(c => 
      c.studentIds && c.studentIds.some(sid => sid.toString() === payload.userId.toString())
    );
    // lets say there are two classes of a student Maths, Physics.
    /*
     * {
     * _id,
     * className,
     * teacherId,
     * studentIds
     * }
     * */

    // lets get student details from the studentIds

    const finalAnswer = await Promise.all(studentClasses.map(async (c) => {
      const studentsDetail = await Promise.all(c.studentIds.map(async (sid) => {
        const student = await userModel.findOne({
          _id: sid
        })
        if (student) {
          const {password, role, ...rest} = student.toObject ? student.toObject() : student
          return rest
        }
        return null
      }))
      return {
        _id: c._id,
        className: c.className,
        teacherId: c.teacherId,
        students: studentsDetail.filter(s => s !== null)
      }
    }))

    return res.status(200).json({
      success: true,
      data: finalAnswer
    })
  }
})

classRouter.get("/:id/my-attendance", async (req, res) => {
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

  const isStudent = payload.role === "student"

  if(!isStudent){
    return res.status(403).json({
      success: false,
      error: "Forbidden, Unauthorized"
    })
  }

  const classId = req.params.id;
  const studentId = payload.userId;

  const attendance = await attendanceModel.find({
    studentId: studentId,
    classId: classId
  })

  return res.status(200).json({
    success: true,
    data: {
      classId: classId,
      attendance: attendance
    }
  })
})

module.exports = classRouter;
