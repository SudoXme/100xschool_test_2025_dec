const mongoose = require("mongoose");

const main= async () => {
  await mongoose.connect("mongodb://localhost:27017/")
}

main();

const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: {
    type: String,
    enum: ["teacher", "student"]
  }
})

const userModel = mongoose.model("User", userSchema);

const classSchema = new mongoose.Schema({
  className: String,
  teacherId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  studentIds: {
    type: [mongoose.Schema.Types.ObjectId],
    ref: "User",
    default: []
  }
})

const classModel = mongoose.model("Class", classSchema);

const attendanceSchema = new mongoose.Schema({
  classId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Class"
  },
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  },
  status: {
    type: String,
    enum: ["present", "absent"]
  },
  date: {
    type: Date,
    default: Date.now
  }
})

const attendanceModel = mongoose.model("Attendance", attendanceSchema);

/*const activeSessionSchema = new mongoose.Schema({
  classId: mongoose.Schema.Types.ObjectId,
  startedAt: Date,
  attendance: {"present" | "absent"}
})

const activeSessionModel = mongoose.model("activeSession", activeSessionSchema)


 * */

module.exports = {
  userModel,
  classModel,
  attendanceModel
  //activeSessionModel
};

