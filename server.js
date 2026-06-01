const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

const Student = require('./models/Student');
const Attendance = require('./models/Attendance');

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: "*" } });

// -----------------------------------------------------
const arduinoStudents = [
    { name: "Ahmed", universityId: "192400249", rfid_uid: "59B9172" },
    { name: "Malak", universityId: "192400275", rfid_uid: "4413F46" },
    { name: "Ziad", universityId: "192400246", rfid_uid: "411D2E1" },
    { name: "Nourhan", universityId: "192400265", rfid_uid: "4512EE8" },
    { name: "Hassan", universityId: "192400142", rfid_uid: "431B2AC" },
    { name: "Maria", universityId: "192400262", rfid_uid: "231E92C" }
];

async function syncStudentsToDB() {
    for (let student of arduinoStudents) {
        await Student.findOneAndUpdate(
            { rfid_uid: student.rfid_uid },
            { name: student.name, universityId: student.universityId },
            { upsert: true, new: true }
        );
    }
    console.log(`👤 All students synced to Web Database!`);
}
// -----------------------------------------------------

mongoose.connect('mongodb://127.0.0.1:27017/attendanceDB')
    .then(async () => {
        console.log('✅ Connected to MongoDB successfully');
        await syncStudentsToDB();
    })
    .catch((err) => console.error('❌ MongoDB Connection Error:', err));

const portName = 'COM5';

try {
    const serialPort = new SerialPort({ path: portName, baudRate: 9600 });
    const parser = serialPort.pipe(new ReadlineParser({ delimiter: '\r\n' }));

    console.log(`🔌 Listening for RFID scans on ${portName}...`);

    parser.on('data', async (line) => {
        const text = line.trim();

        if (!text.includes("Card ID:")) return;

        const cleanUID = text.replace("Card ID:", "").trim();

        try {
            const student = await Student.findOne({ rfid_uid: cleanUID });

            if (student) {

                const lastRecord = await Attendance.findOne({ studentId: student._id }).sort({ _id: -1 });


                let currentStatus = 'Present';
                if (lastRecord && lastRecord.status === 'Present') {
                    currentStatus = 'Out';
                }

                const timeNow = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

                const newAttendance = new Attendance({
                    studentId: student._id,
                    time: timeNow,
                    status: currentStatus
                });
                await newAttendance.save();

                console.log(`✅ ${student.name} is ${currentStatus}`);

                io.emit('new_attendance', {
                    id: student._id,
                    name: student.name,
                    universityId: student.universityId,
                    time: timeNow,
                    status: currentStatus
                });
            } else {
                console.log(`❌ Unknown Card! UID (${cleanUID})`);
            }
        } catch (error) {
            console.error('Error processing scan:', error);
        }
    });

} catch (error) {
    console.error(`⚠️ Could not open Serial Port ${portName}`);
}

const PORT = 5000;
server.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
});