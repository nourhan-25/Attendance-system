const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema({
    name: { type: String, required: true },
    universityId: { type: String, required: true },
    rfid_uid: { type: String, required: true, unique: true }
});

module.exports = mongoose.model('Student', studentSchema);