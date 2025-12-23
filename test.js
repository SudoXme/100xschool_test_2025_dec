// Simple test script for the Live Attendance System
// Run this after starting the server: node test.js

const BASE_URL = 'http://localhost:3000';

let teacherToken = '';
let studentToken = '';
let teacherId = '';
let studentId = '';
let classId = '';

const TEST_EMAIL_TEACHER = `test_teacher_${Date.now()}@test.com`;
const TEST_EMAIL_STUDENT = `test_student_${Date.now()}@test.com`;
const TEST_PASSWORD = 'testpass123';

async function test(endpoint, method, headers, body, testName) {
  try {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json', ...headers }
    };
    if (body) options.body = JSON.stringify(body);
    
    const res = await fetch(`${BASE_URL}${endpoint}`, options);
    const data = await res.json();
    
    if (data.success) {
      console.log(`✅ ${testName}`);
      return { success: true, data };
    } else {
      console.log(`❌ ${testName}: ${data.error}`);
      return { success: false, error: data.error };
    }
  } catch (error) {
    console.log(`❌ ${testName}: ${error.message}`);
    return { success: false, error: error.message };
  }
}

async function runTests() {
  console.log('🧪 Starting Backend Tests...\n');

  // Test 1: Teacher Signup
  const signupTeacher = await test('/auth/signup', 'POST', {}, {
    name: 'Test Teacher',
    email: TEST_EMAIL_TEACHER,
    password: TEST_PASSWORD,
    role: 'teacher'
  }, 'Test 1: Teacher Signup');
  if (signupTeacher.success) teacherId = signupTeacher.data._id;

  // Test 2: Student Signup
  const signupStudent = await test('/auth/signup', 'POST', {}, {
    name: 'Test Student',
    email: TEST_EMAIL_STUDENT,
    password: TEST_PASSWORD,
    role: 'student'
  }, 'Test 2: Student Signup');
  if (signupStudent.success) studentId = signupStudent.data._id;

  // Test 3: Teacher Login
  const loginTeacher = await test('/auth/login', 'POST', {}, {
    email: TEST_EMAIL_TEACHER,
    password: TEST_PASSWORD
  }, 'Test 3: Teacher Login');
  if (loginTeacher.success) teacherToken = loginTeacher.data.token;

  // Test 4: Student Login
  const loginStudent = await test('/auth/login', 'POST', {}, {
    email: TEST_EMAIL_STUDENT,
    password: TEST_PASSWORD
  }, 'Test 4: Student Login');
  if (loginStudent.success) studentToken = loginStudent.data.token;

  // Test 5: Get Me (Teacher)
  await test('/auth/me', 'GET', { 'Authorization': `Bearer ${teacherToken}` }, null, 'Test 5: Get Me (Teacher)');

  // Test 6: Create Class
  const createClass = await test('/class', 'POST', { 'Authorization': `Bearer ${teacherToken}` }, {
    className: 'Test Class'
  }, 'Test 6: Create Class');
  if (createClass.success) classId = createClass.data._id;

  // Test 7: Add Student to Class
  await test(`/class/${classId}/add-student`, 'POST', { 'Authorization': `Bearer ${teacherToken}` }, {
    studentId: studentId
  }, 'Test 7: Add Student to Class');

  // Test 8: Get Class (Teacher)
  await test(`/class/${teacherId}`, 'GET', { 'Authorization': `Bearer ${teacherToken}` }, null, 'Test 8: Get Class (Teacher)');

  // Test 9: Get Class (Student)
  await test(`/class/${studentId}`, 'GET', { 'Authorization': `Bearer ${studentToken}` }, null, 'Test 9: Get Class (Student)');

  // Test 10: Get Students
  await test('/students', 'GET', { 'Authorization': `Bearer ${teacherToken}` }, null, 'Test 10: Get Students');

  // Test 11: Start Attendance
  await test('/attendance/start', 'POST', { 'Authorization': `Bearer ${teacherToken}` }, {
    classId: classId
  }, 'Test 11: Start Attendance');

  // Test 12: Get My Attendance
  await test(`/class/${classId}/my-attendance`, 'GET', { 'Authorization': `Bearer ${studentToken}` }, null, 'Test 12: Get My Attendance');

  console.log('\n✅ All tests completed!');
}

runTests().catch(console.error);
