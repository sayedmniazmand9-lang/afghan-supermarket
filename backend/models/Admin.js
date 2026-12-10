const mongoose = require("mongoose");

const adminSchema = new mongoose.Schema({

    username: {
        type: String,
        required: [true, "Admin username is required."],
        unique: true,
        trim: true,
        minlength: [3, "Username must contain at least 3 characters."]
    },

    password: {
        type: String,
        required: [true, "Admin password is required."],
        minlength: [8, "Password must contain at least 8 characters."]
    }

}, {
    timestamps: true
});

// Create Admin Model
const Admin = mongoose.model("Admin", adminSchema);

module.exports = Admin;