const mongoose = require("mongoose");

const productSchema = new mongoose.Schema({

    name: {
        type: String,
        required: [true, "Product name is required."],
        trim: true,
        minlength: [2, "Product name must contain at least 2 characters."],
        maxlength: [120, "Product name cannot exceed 120 characters."]
    },

    category: {
        type: String,
        required: [true, "Product category is required."],
        trim: true,
        minlength: [2, "Category must contain at least 2 characters."],
        maxlength: [80, "Category cannot exceed 80 characters."]
    },

    price: {
        type: Number,
        required: [true, "Product price is required."],
        min: [0, "Product price cannot be negative."],
        max: [1000000000, "Product price is too high."],
        validate: {
            validator: Number.isFinite,
            message: "Product price must be a valid number."
        }
    },

    image: {
        type: String,
        default: "",
        trim: true,
        maxlength: [2048, "Image URL is too long."],
        validate: {
            validator: function(value) {
                if (!value) return true;

                try {
                    const url = new URL(value);

                    return (
                        url.protocol === "https:" ||
                        url.protocol === "http:"
                    );
                } catch {
                    return false;
                }
            },
            message: "Image must be a valid HTTP or HTTPS URL."
        }
    },

    description: {
        type: String,
        default: "",
        trim: true,
        maxlength: [1000, "Description cannot exceed 1000 characters."]
    },

    stock: {
        type: Number,
        default: 0,
        min: [0, "Product stock cannot be negative."],
        max: [1000000, "Product stock is too high."],
        validate: {
            validator: Number.isSafeInteger,
            message: "Product stock must be a whole number."
        }
    },

    isAvailable: {
        type: Boolean,
        default: true
    }

}, {
    timestamps: true
});

// Create Product Model
const Product = mongoose.model("Product", productSchema);

module.exports = Product;