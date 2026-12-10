const mongoose = require("mongoose");

// =====================================
// ORDER PRODUCT SCHEMA
// =====================================

const productSchema = new mongoose.Schema({

    productId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: "Product"
    },

    name: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 120
    },

    price: {
        type: Number,
        required: true,
        min: 0,
        max: 1000000000,
        validate: Number.isFinite
    },

    quantity: {
        type: Number,
        required: true,
        min: 1,
        max: 1000000,
        validate: {
            validator: Number.isSafeInteger,
            message: "Product quantity must be a whole number."
        }
    }

}, { _id: false });

// =====================================
// ORDER SCHEMA
// =====================================

const orderSchema = new mongoose.Schema({

    customerName: {
        type: String,
        required: true,
        trim: true,
        minlength: 2,
        maxlength: 100
    },

    customerPhone: {
        type: String,
        required: true,
        trim: true,
        minlength: 7,
        maxlength: 20
    },

    province: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100
    },

    district: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100
    },

    village: {
        type: String,
        trim: true,
        default: "",
        maxlength: 100
    },

    address: {
        type: String,
        required: true,
        trim: true,
        minlength: 3,
        maxlength: 500
    },

    items: {
        type: [productSchema],
        required: true,
        validate: {
            validator: items =>
                Array.isArray(items) &&
                items.length > 0 &&
                items.length <= 100,
            message: "An order must contain between 1 and 100 products."
        }
    },

    paymentMethod: {
        type: String,
        required: true,
        enum: [
            "Cash on Delivery",
            "Mobile Money",
            "Bank Transfer"
        ]
    },

    deliveryFee: {
        type: Number,
        default: 0,
        min: 0,
        max: 1000000,
        validate: Number.isFinite
    },

    status: {
        type: String,
        enum: [
            "Pending",
            "Confirmed",
            "Preparing",
            "Out for Delivery",
            "Delivered",
            "Cancelled"
        ],
        default: "Pending"
    },

    stockRestored: {
        type: Boolean,
        default: false
    }

}, {
    timestamps: true
});

// =====================================
// CREATE ORDER MODEL
// =====================================

const Order = mongoose.model("Order", orderSchema);

module.exports = Order;