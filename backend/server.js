require("dotenv").config();

const mongoose = require("mongoose");
const cors = require("cors");
const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const rateLimit = require("express-rate-limit");
const helmet = require("helmet");

const Order = require("./models/Order");
const Product = require("./models/Product");
const Admin = require("./models/Admin");

const app = express();

const PORT = process.env.PORT || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

// =====================================
// ENVIRONMENT VALIDATION
// =====================================

if (!process.env.MONGODB_URI) {
    console.error("MONGODB_URI is missing.");
    process.exit(1);
}

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("JWT_SECRET must contain at least 32 characters.");
    process.exit(1);
}

// =====================================
// RATE LIMITERS
// =====================================

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    message: {
        message: "Too many login attempts. Try again after 15 minutes."
    },
    standardHeaders: true,
    legacyHeaders: false
});

const trackingLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: {
        message: "Too many tracking attempts. Please try again later."
    },
    standardHeaders: true,
    legacyHeaders: false
});

const orderLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    message: {
        message: "Too many order attempts. Please try again later."
    },
    standardHeaders: true,
    legacyHeaders: false
});

const adminApiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: "Too many requests. Please try again later."
    },
    standardHeaders: true,
    legacyHeaders: false
});

// =====================================
// GENERAL HELPERS
// =====================================

function isObjectPayload(body) {
    return (
        body !== null &&
        typeof body === "object" &&
        !Array.isArray(body)
    );
}

function isOptionalString(value, maxLength) {
    return (
        value === undefined ||
        (
            typeof value === "string" &&
            value.length <= maxLength
        )
    );
}

// =====================================
// MIDDLEWARE
// =====================================

app.disable("x-powered-by");

app.use(cors({
    origin: [
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],
    credentials: true
}));

app.use(express.json({
    limit: "1mb"
}));

app.use(express.urlencoded({
    extended: false,
    limit: "1mb"
}));

app.use(cookieParser());

// =====================================
// HELMET SECURITY
// =====================================

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            ...helmet.contentSecurityPolicy.getDefaultDirectives(),

            "img-src": [
                "'self'",
                "data:",
                "https:"
            ],

            "script-src": [
                "'self'",
                "'unsafe-inline'"
            ],

            "script-src-attr": [
                "'unsafe-inline'"
            ]
        }
    }
}));

// =====================================
// REQUEST LOGGER
// =====================================

app.use((req, res, next) => {

    console.log(
        "INCOMING REQUEST:",
        req.method,
        req.path
    );

    next();

});

// =====================================
// ADMIN INITIALIZATION
// =====================================

async function initializeAdmin() {

    if (
        !process.env.ADMIN_USERNAME ||
        !process.env.ADMIN_PASSWORD
    ) {
        console.error("Admin credentials are missing.");
        return;
    }

    try {

        const username = process.env.ADMIN_USERNAME.trim();

        const existingAdmin = await Admin.findOne({
            username
        });

        if (!existingAdmin) {

            const hashedPassword = await bcrypt.hash(
                process.env.ADMIN_PASSWORD,
                12
            );

            await Admin.create({
                username,
                password: hashedPassword
            });

            console.log("Admin account initialized successfully!");

        } else {

            console.log("Admin account already exists.");

        }

    } catch (error) {

        console.error("Admin initialization error:", error);

        throw error;

    }

}

// =====================================
// ADMIN LOGIN
// =====================================

app.post("/api/admin/login", loginLimiter, async (req, res) => {

    try {

        if (!isObjectPayload(req.body)) {
            return res.status(400).json({
                message: "Invalid login information."
            });
        }

        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password ||
            username.length > 100 ||
            password.length > 200
        ) {
            return res.status(400).json({
                message: "Username and password are required."
            });
        }

        const admin = await Admin.findOne({
            username: username.trim()
        });

        if (!admin) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const passwordMatch = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Invalid username or password."
            });
        }

        const token = jwt.sign(
            {
                adminId: admin._id.toString(),
                username: admin.username
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "2h"
            }
        );

        res.cookie("adminToken", token, {
            httpOnly: true,
            secure: IS_PRODUCTION,
            sameSite: "strict",
            maxAge: 2 * 60 * 60 * 1000,
            path: "/"
        });

        return res.json({
            message: "Admin login successful!"
        });

    } catch (error) {

        console.error("Admin login error:", error);

        return res.status(500).json({
            message: "Login failed."
        });

    }

});

// =====================================
// ADMIN AUTHENTICATION
// =====================================

function requireAdmin(req, res, next) {

    const token = req.cookies?.adminToken;

    if (!token) {

        if (req.path === "/admin.html") {
            return res.redirect("/login.html");
        }

        return res.status(401).json({
            message: "Please log in as admin."
        });

    }

    try {

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.admin = decoded;

        return next();

    } catch (error) {

        if (req.path === "/admin.html") {
            return res.redirect("/login.html");
        }

        return res.status(401).json({
            message: "Invalid or expired admin session."
        });

    }

}

// =====================================
// ADMIN LOGOUT
// =====================================

app.post("/api/admin/logout", requireAdmin, (req, res) => {

    res.clearCookie("adminToken", {
        httpOnly: true,
        secure: IS_PRODUCTION,
        sameSite: "strict",
        path: "/"
    });

    return res.json({
        message: "Admin logged out successfully!"
    });

});

// =====================================
// GET ALL ORDERS
// =====================================

app.get(
    "/api/orders",
    requireAdmin,
    adminApiLimiter,
    async (req, res) => {

        try {

            const orders = await Order.find()
                .sort({ createdAt: -1 })
                .limit(1000)
                .lean();

            return res.json(orders);

        } catch (error) {

            console.error("Fetch orders error:", error);

            return res.status(500).json({
                message: "Error fetching orders."
            });

        }

    }
);

// =====================================
// UPDATE ORDER STATUS
// =====================================

app.patch(
    "/api/orders/:id/status",
    requireAdmin,
    adminApiLimiter,
    async (req, res) => {

        const session = await mongoose.startSession();

        try {

            if (!isObjectPayload(req.body)) {
                return res.status(400).json({
                    message: "Invalid request."
                });
            }

            const { status } = req.body;

            const allowedStatuses = [
                "Pending",
                "Confirmed",
                "Preparing",
                "Out for Delivery",
                "Delivered",
                "Cancelled"
            ];

            if (
                typeof status !== "string" ||
                !allowedStatuses.includes(status)
            ) {
                return res.status(400).json({
                    message: "Invalid order status."
                });
            }

            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid order ID."
                });
            }

            let updatedOrder;

            await session.withTransaction(async () => {

                const order = await Order.findById(
                    req.params.id
                ).session(session);

                if (!order) {
                    const error = new Error("ORDER_NOT_FOUND");
                    error.statusCode = 404;
                    throw error;
                }

                if (
                    order.status === "Cancelled" &&
                    status !== "Cancelled"
                ) {
                    const error = new Error("CANCELLED_ORDER");
                    error.statusCode = 400;
                    throw error;
                }

                // Restore stock only once
                if (
                    status === "Cancelled" &&
                    !order.stockRestored
                ) {

                    for (const item of order.items) {

                        await Product.updateOne(
                            {
                                _id: item.productId
                            },
                            {
                                $inc: {
                                    stock: item.quantity
                                }
                            },
                            {
                                session
                            }
                        );

                    }

                    order.stockRestored = true;

                }

                order.status = status;

                await order.save({
                    session
                });

                updatedOrder = order;

            });

            return res.json({
                message: "Order status updated successfully!",
                order: updatedOrder
            });

        } catch (error) {

            console.error("Status update error:", error);

            return res.status(error.statusCode || 500).json({
                message:
                    error.statusCode === 404
                        ? "Order not found."
                        : error.statusCode === 400
                            ? "Cancelled orders cannot be reopened."
                            : "Error updating order status."
            });

        } finally {

            await session.endSession();

        }

    }
);

// =====================================
// RECEIVE CUSTOMER ORDERS
// =====================================

app.post("/api/orders", orderLimiter, async (req, res) => {

    const session = await mongoose.startSession();

    try {

        if (!isObjectPayload(req.body)) {
            return res.status(400).json({
                message: "Invalid order information."
            });
        }

        const {
            customerName,
            customerPhone,
            province,
            district,
            village,
            address,
            items,
            paymentMethod
        } = req.body;

        if (
            typeof customerName !== "string" ||
            customerName.trim().length < 2 ||
            customerName.length > 100 ||

            typeof customerPhone !== "string" ||
            customerPhone.trim().length < 7 ||
            customerPhone.length > 20 ||

            typeof address !== "string" ||
            address.trim().length < 3 ||
            address.length > 500 ||

            !Array.isArray(items) ||
            items.length === 0 ||
            items.length > 100 ||

            typeof paymentMethod !== "string"
        ) {
            return res.status(400).json({
                message: "Please provide valid order information."
            });
        }

        if (
            !isOptionalString(province, 100) ||
            !isOptionalString(district, 100) ||
            !isOptionalString(village, 100)
        ) {
            return res.status(400).json({
                message: "Invalid delivery address information."
            });
        }

        const allowedPaymentMethods = [
            "Cash on Delivery",
            "Mobile Money",
            "Bank Transfer"
        ];

        if (!allowedPaymentMethods.includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method."
            });
        }

        // Combine duplicate products
        const quantities = new Map();

        for (const item of items) {

            if (
                !item ||
                typeof item.productId !== "string" ||
                !mongoose.isValidObjectId(item.productId) ||
                !Number.isSafeInteger(item.quantity) ||
                item.quantity < 1 ||
                item.quantity > 1000000
            ) {
                return res.status(400).json({
                    message: "Invalid product or quantity."
                });
            }

            const productId = item.productId;

            const quantity =
                (quantities.get(productId) || 0) +
                item.quantity;

            if (!Number.isSafeInteger(quantity)) {
                return res.status(400).json({
                    message: "Invalid product quantity."
                });
            }

            quantities.set(productId, quantity);

        }

        let createdOrder;

        await session.withTransaction(async () => {

            const verifiedItems = [];

            // Deduct stock inside the transaction
            for (const [productId, quantity] of quantities) {

                const product = await Product.findOneAndUpdate(
                    {
                        _id: productId,
                        isAvailable: true,
                        stock: {
                            $gte: quantity
                        }
                    },
                    {
                        $inc: {
                            stock: -quantity
                        }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!product) {

                    const error = new Error("INSUFFICIENT_STOCK");

                    error.statusCode = 400;

                    throw error;

                }

                verifiedItems.push({

                    productId: product._id,

                    name: product.name,

                    price: product.price,

                    quantity

                });

            }

            const orders = await Order.create([{

                customerName: customerName.trim(),

                customerPhone: customerPhone.trim(),

                province: province?.trim() || "",

                district: district?.trim() || "",

                village: village?.trim() || "",

                address: address.trim(),

                items: verifiedItems,

                paymentMethod,

                deliveryFee: 0,

                status: "Pending"

            }], {
                session
            });

            createdOrder = orders[0];

        });

        return res.status(201).json({

            message: "Your order has been received successfully!",

            order: createdOrder

        });

    } catch (error) {

        console.error("Order error:", error);

        return res.status(error.statusCode || 500).json({

            message:
                error.statusCode === 400
                    ? "A product is unavailable or has insufficient stock."
                    : "Error saving order."

        });

    } finally {

        await session.endSession();

    }

});

// =====================================
// TRACK CUSTOMER ORDER
// =====================================

app.post(
    "/api/orders/track",
    trackingLimiter,
    async (req, res) => {

        try {

            if (!isObjectPayload(req.body)) {
                return res.status(400).json({
                    message: "Invalid tracking information."
                });
            }

            const {
                orderId,
                customerPhone
            } = req.body;

            if (
                typeof orderId !== "string" ||
                typeof customerPhone !== "string" ||
                !orderId.trim() ||
                !customerPhone.trim() ||
                customerPhone.length > 20
            ) {
                return res.status(400).json({
                    message: "Order ID and phone number are required."
                });
            }

            if (!mongoose.isValidObjectId(orderId.trim())) {
                return res.status(404).json({
                    message: "Order not found. Please check your details."
                });
            }

            const order = await Order.findOne({

                _id: orderId.trim(),

                customerPhone: customerPhone.trim()

            }).select(
                "customerName customerPhone province district village address paymentMethod deliveryFee items status createdAt"
            ).lean();

            if (!order) {
                return res.status(404).json({
                    message: "Order not found. Please check your details."
                });
            }

            return res.json({

                message: "Order found successfully!",

                order

            });

        } catch (error) {

            console.error("Order tracking error:", error);

            return res.status(500).json({
                message: "Unable to track order right now."
            });

        }

    }
);

// =====================================
// ADD A NEW PRODUCT
// =====================================

app.post(
    "/api/products",
    requireAdmin,
    adminApiLimiter,
    async (req, res) => {

        try {

            if (!isObjectPayload(req.body)) {
                return res.status(400).json({
                    message: "Invalid product information."
                });
            }

            const {
                name,
                category,
                price,
                image,
                description,
                stock
            } = req.body;

            const newProduct = await Product.create({

                name,
                category,
                price,
                image,
                description,
                stock

            });

            return res.status(201).json({

                message: "Product added successfully!",

                product: newProduct

            });

        } catch (error) {

            console.error("Add product error:", error);

            return res.status(400).json({

                message: "Invalid product information."

            });

        }

    }
);

// =====================================
// GET ALL PRODUCTS
// =====================================

app.get("/api/products", async (req, res) => {

    try {

        const products = await Product.find()
            .sort({ createdAt: -1 })
            .lean();

        return res.json(products);

    } catch (error) {

        console.error("Fetch products error:", error);

        return res.status(500).json({
            message: "Error fetching products."
        });

    }

});

// =====================================
// UPDATE A PRODUCT
// =====================================

app.patch(
    "/api/products/:id",
    requireAdmin,
    adminApiLimiter,
    async (req, res) => {

        try {

            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid product ID."
                });
            }

            if (!isObjectPayload(req.body)) {
                return res.status(400).json({
                    message: "Invalid product information."
                });
            }

            const allowedFields = [
                "name",
                "category",
                "price",
                "image",
                "description",
                "stock",
                "isAvailable"
            ];

            const updates = {};

            for (const field of allowedFields) {

                if (req.body[field] !== undefined) {
                    updates[field] = req.body[field];
                }

            }

            if (Object.keys(updates).length === 0) {
                return res.status(400).json({
                    message: "No valid product information provided."
                });
            }

            const updatedProduct = await Product.findByIdAndUpdate(

                req.params.id,

                {
                    $set: updates
                },

                {
                    new: true,
                    runValidators: true
                }

            );

            if (!updatedProduct) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            return res.json({

                message: "Product updated successfully!",

                product: updatedProduct

            });

        } catch (error) {

            console.error("Update product error:", error);

            return res.status(400).json({

                message: "Invalid product information."

            });

        }

    }
);

// =====================================
// DELETE A PRODUCT
// =====================================

app.delete(
    "/api/products/:id",
    requireAdmin,
    adminApiLimiter,
    async (req, res) => {

        try {

            if (!mongoose.isValidObjectId(req.params.id)) {
                return res.status(400).json({
                    message: "Invalid product ID."
                });
            }

            const deletedProduct = await Product.findByIdAndDelete(
                req.params.id
            );

            if (!deletedProduct) {
                return res.status(404).json({
                    message: "Product not found."
                });
            }

            return res.json({

                message: "Product deleted successfully!",

                product: deletedProduct

            });

        } catch (error) {

            console.error("Delete product error:", error);

            return res.status(500).json({
                message: "Error deleting product."
            });

        }

    }
);

// =====================================
// PROTECT ADMIN DASHBOARD
// =====================================

app.get("/admin.html", requireAdmin, (req, res) => {

    res.sendFile(
        path.join(__dirname, "../frontend/admin.html")
    );

});

// =====================================
// SERVE FRONTEND FILES
// =====================================

app.use(express.static(
    path.join(__dirname, "../frontend")
));

// =====================================
// HANDLE UNKNOWN API ROUTES
// =====================================

app.use("/api", (req, res) => {

    return res.status(404).json({
        message: "API endpoint not found."
    });

});

// =====================================
// GENERAL ERROR HANDLER
// =====================================

app.use((error, req, res, next) => {

    console.error("Server error:", error);

    if (res.headersSent) {
        return next(error);
    }

    return res.status(500).json({
        message: "An unexpected server error occurred."
    });

});

// =====================================
// START SERVER
// =====================================

async function startServer() {

    try {

        await mongoose.connect(process.env.MONGODB_URI);

        console.log("MongoDB connected successfully!");

        await initializeAdmin();

        app.listen(PORT, "0.0.0.0", () => {

            console.log(
                `Server running at http://localhost:${PORT}`
            );

        });

    } catch (error) {

        console.error("Server startup error:", error);

        process.exit(1);

    }

}

startServer();