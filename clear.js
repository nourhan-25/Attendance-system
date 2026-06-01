const mongoose = require('mongoose');
const Attendance = require('./models/Attendance');

mongoose.connect('mongodb://127.0.0.1:27017/attendanceDB')
    .then(async () => {

        await Attendance.deleteMany({});
        console.log("🗑️ All old attendance records cleared!");
        process.exit();
    });