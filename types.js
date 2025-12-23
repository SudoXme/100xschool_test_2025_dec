const zod = require("zod");

const userZodSchema = zod.object({
  name: zod.string(),
  email: zod.email(),
  password: zod.string().min(6),
  role: zod.enum(["teacher","student"])
})

const loginZodSchema = zod.object({
  email: zod.email(),
  password: zod.string()
})

const classNameZodSchema = zod.object({
  className: zod.string()
})

const idZodSchema = zod.object({
  studentId: zod.string().min(1)
})

const classIdZodSchema = zod.object({
  classId: zod.string().min(1)
})

module.exports = {
  userZodSchema,
  loginZodSchema,
  classNameZodSchema,
  idZodSchema,
  classIdZodSchema
};
